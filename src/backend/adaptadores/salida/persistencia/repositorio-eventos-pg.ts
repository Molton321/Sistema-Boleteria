import { Pool, PoolClient } from 'pg';
import { EstadoEvento, Evento } from '../../../hexagono/dominio/evento';
import { Localidad } from '../../../hexagono/dominio/localidad';
import { RepositorioEventos } from '../../../hexagono/puertos/salida/repositorio-eventos';

interface FilaEvento {
  id: string;
  organizador_id: string;
  nombre: string;
  fecha_hora_inicio: Date;
  lugar: string;
  estado: EstadoEvento;
}

interface FilaLocalidad {
  id: string;
  evento_id: string;
  nombre: string;
  aforo: number;
  precio_cop: number;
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
