import { Pool, PoolClient } from 'pg';
import { EstadoEvento, Evento } from '../../../hexagono/dominio/evento';
import { Localidad } from '../../../hexagono/dominio/localidad';
import {
  CupoLocalidad,
  EventoEnCartelera,
  RepositorioEventos,
  ReservaAnuladaResumen,
} from '../../../hexagono/puertos/salida/repositorio-eventos';

interface FilaEvento {
  id: string;
  organizador_id: string;
  nombre: string;
  fecha_hora_inicio: Date;
  lugar: string;
  estado: EstadoEvento;
}

interface FilaCupo {
  localidad_id: string;
  cupo_disponible: string;
}

interface FilaLocalidad {
  id: string;
  evento_id: string;
  nombre: string;
  aforo: number;
  precio_cop: number;
}

interface FilaReservaAnulada {
  id: string;
  comprador_documento: string;
  comprador_correo: string;
}

export class RepositorioEventosPG implements RepositorioEventos {
  constructor(private readonly pool: Pool) {}

  /** Guarda el evento y sus localidades en una sola transacción. */
  async guardar(evento: Evento): Promise<void> {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      await this.guardarEvento(cliente, evento);
      await this.guardarLocalidades(cliente, evento);
      await cliente.query('COMMIT');
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }

  async buscarPorId(eventoId: string): Promise<Evento | null> {
    const eventos = await this.consultarEventos('WHERE id = $1', [eventoId]);
    return eventos[0] ?? null;
  }

  async listarPorOrganizador(organizadorId: string): Promise<Evento[]> {
    return this.consultarEventos('WHERE organizador_id = $1', [organizadorId]);
  }

  /**
   * CU-03 (RN-b): cupo = aforo − boletas emitidas − boletas en reservas VIGENTES no vencidas en `ahora`.
   * `ahora` viene del puerto Reloj; no se usa NOW() de PostgreSQL (ADR-008).
   */
  async listarCarteleraPublicada(ahora: Date): Promise<EventoEnCartelera[]> {
    const eventos = await this.consultarEventos("WHERE estado = 'PUBLICADO'", []);
    if (eventos.length === 0) {
      return [];
    }

    const cupos = await this.pool.query<FilaCupo>(
      `SELECT l.id AS localidad_id,
              l.aforo
                - COALESCE(b.emitidas, 0)
                - COALESCE(r.reservadas, 0) AS cupo_disponible
         FROM localidades l
         LEFT JOIN (SELECT localidad_id, COUNT(*) AS emitidas
                      FROM boletas
                     GROUP BY localidad_id) b ON b.localidad_id = l.id
         LEFT JOIN (SELECT localidad_id, SUM(cantidad) AS reservadas
                      FROM reservas
                     WHERE estado = 'VIGENTE' AND fecha_vencimiento > $2
                     GROUP BY localidad_id) r ON r.localidad_id = l.id
        WHERE l.evento_id = ANY($1::uuid[])`,
      [eventos.map((evento) => evento.id), ahora]
    );

    const cupoPorLocalidad = new Map<string, number>(
      cupos.rows.map((fila) => [fila.localidad_id, Number(fila.cupo_disponible)])
    );
    return eventos.map((evento) => ({
      evento,
      cupos: evento.localidades.map(
        (localidad): CupoLocalidad => ({
          localidadId: localidad.id,
          cupoDisponible: cupoPorLocalidad.get(localidad.id) ?? localidad.aforo,
        })
      ),
    }));
  }

  /**
   * CU-07: en una transacción ACID retira el evento (CANCELADO), marca vencidas las reservas
   * expiradas en `ahora` (ADR-008) y anula las reservas vigentes activas.
   */
  async cancelarEventoYAnularReservasVigentes(
    eventoId: string,
    ahora: Date
  ): Promise<ReservaAnuladaResumen[]> {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      await cliente.query("UPDATE eventos SET estado = 'CANCELADO' WHERE id = $1", [eventoId]);
      await cliente.query(
        `UPDATE reservas
            SET estado = 'VENCIDA'
          WHERE evento_id = $1
            AND estado = 'VIGENTE'
            AND fecha_vencimiento <= $2`,
        [eventoId, ahora]
      );
      const resultado = await cliente.query<FilaReservaAnulada>(
        `UPDATE reservas
            SET estado = 'ANULADA'
          WHERE evento_id = $1
            AND estado = 'VIGENTE'
          RETURNING id, comprador_documento, comprador_correo`,
        [eventoId]
      );
      await cliente.query('COMMIT');
      return resultado.rows.map((fila) => ({
        reservaId: fila.id,
        compradorDocumento: fila.comprador_documento,
        compradorCorreo: fila.comprador_correo,
      }));
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }

  private async guardarEvento(cliente: PoolClient, evento: Evento): Promise<void> {
    await cliente.query(
      `INSERT INTO eventos (id, organizador_id, nombre, fecha_hora_inicio, lugar, estado)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE
         SET nombre = EXCLUDED.nombre,
             fecha_hora_inicio = EXCLUDED.fecha_hora_inicio,
             lugar = EXCLUDED.lugar,
             estado = EXCLUDED.estado`,
      [
        evento.id,
        evento.organizadorId,
        evento.nombre,
        evento.fechaHoraInicio,
        evento.lugar,
        evento.estado,
      ]
    );
  }

  private async guardarLocalidades(cliente: PoolClient, evento: Evento): Promise<void> {
    const ids = evento.localidades.map((localidad) => localidad.id);
    await cliente.query(
      'DELETE FROM localidades WHERE evento_id = $1 AND NOT (id = ANY($2::uuid[]))',
      [evento.id, ids]
    );
    for (const localidad of evento.localidades) {
      await cliente.query(
        `INSERT INTO localidades (id, evento_id, nombre, aforo, precio_cop)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE
           SET nombre = EXCLUDED.nombre,
               aforo = EXCLUDED.aforo,
               precio_cop = EXCLUDED.precio_cop`,
        [localidad.id, evento.id, localidad.nombre, localidad.aforo, localidad.precioCop]
      );
    }
  }

  private async consultarEventos(filtro: string, parametros: unknown[]): Promise<Evento[]> {
    const eventos = await this.pool.query<FilaEvento>(
      `SELECT id, organizador_id, nombre, fecha_hora_inicio, lugar, estado
         FROM eventos ${filtro}
        ORDER BY fecha_hora_inicio`,
      parametros
    );
    if (eventos.rows.length === 0) {
      return [];
    }

    const localidades = await this.pool.query<FilaLocalidad>(
      `SELECT id, evento_id, nombre, aforo, precio_cop
         FROM localidades
        WHERE evento_id = ANY($1::uuid[])
        ORDER BY precio_cop, nombre`,
      [eventos.rows.map((fila) => fila.id)]
    );

    return eventos.rows.map((fila) =>
      Evento.reconstituir({
        id: fila.id,
        organizadorId: fila.organizador_id,
        nombre: fila.nombre,
        fechaHoraInicio: fila.fecha_hora_inicio,
        lugar: fila.lugar,
        estado: fila.estado,
        localidades: localidades.rows
          .filter((localidad) => localidad.evento_id === fila.id)
          .map(
            (localidad) =>
              new Localidad({
                id: localidad.id,
                nombre: localidad.nombre,
                aforo: localidad.aforo,
                precioCop: localidad.precio_cop,
              })
          ),
      })
    );
  }
}
