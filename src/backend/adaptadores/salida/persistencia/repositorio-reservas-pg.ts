import { Pool, PoolClient } from 'pg';
import { Comprador, TipoPublico } from '../../../hexagono/dominio/comprador';
import { ErrorNoEncontrado } from '../../../hexagono/dominio/errores-dominio';
import { EstadoReserva, Reserva } from '../../../hexagono/dominio/reserva';
import {
  ContextoLocalidadBloqueada,
  EstadoEventoParaReserva,
  OperacionTransaccionalReserva,
  RepositorioReservas,
} from '../../../hexagono/puertos/salida/repositorio-reservas';

const PATRON_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface FilaLocalidadBloqueada {
  localidad_id: string;
  evento_id: string;
  aforo: number;
  precio_cop: number;
  evento_estado: EstadoEventoParaReserva;
  evento_fecha_hora_inicio: Date | string;
}

interface FilaConteo {
  total: number;
}

interface FilaDescuentoUsado {
  ya_uso: boolean;
}

interface FilaReserva {
  id: string;
  evento_id: string;
  localidad_id: string;
  comprador_documento: string;
  comprador_correo: string;
  comprador_celular: string;
  tipo_publico: TipoPublico;
  cantidad: number;
  estado: EstadoReserva;
  valor_total_cop: number;
  descuento_aplicado_cop: number;
  uso_descuento_sia: boolean;
  fecha_creacion: Date | string;
  fecha_vencimiento: Date | string;
}

const SQL_UPSERT_RESERVA = `
  INSERT INTO reservas (
    id, evento_id, localidad_id,
    comprador_documento, comprador_correo, comprador_celular,
    tipo_publico, cantidad, estado,
    valor_total_cop, descuento_aplicado_cop, uso_descuento_sia,
    fecha_creacion, fecha_vencimiento
  ) VALUES (
    $1, $2, $3,
    $4, $5, $6,
    $7, $8, $9,
    $10, $11, $12,
    $13, $14
  )
  ON CONFLICT (id) DO UPDATE
  SET estado = EXCLUDED.estado,
      valor_total_cop = EXCLUDED.valor_total_cop,
      descuento_aplicado_cop = EXCLUDED.descuento_aplicado_cop,
      uso_descuento_sia = EXCLUDED.uso_descuento_sia,
      fecha_vencimiento = EXCLUDED.fecha_vencimiento
`;

function esUuidValido(valor: string): boolean {
  return PATRON_UUID.test(valor.trim());
}

function convertirAFecha(valor: Date | string): Date {
  return valor instanceof Date ? new Date(valor.getTime()) : new Date(valor);
}

function parametrosReserva(reserva: Reserva): unknown[] {
  return [
    reserva.id,
    reserva.eventoId,
    reserva.localidadId,
    reserva.comprador.documento,
    reserva.comprador.correo,
    reserva.comprador.celular,
    reserva.comprador.tipoPublico,
    reserva.cantidad,
    reserva.estado,
    reserva.valorTotalCop,
    reserva.descuentoAplicadoCop,
    reserva.usoDescuentoSia,
    reserva.fechaCreacion,
    reserva.fechaVencimiento,
  ];
}

function reconstruirReservaDesdeFila(fila: FilaReserva): Reserva {
  const comprador = Comprador.crear({
    documento: fila.comprador_documento,
    correo: fila.comprador_correo,
    celular: fila.comprador_celular,
    tipoPublico: fila.tipo_publico,
  });

  return Reserva.reconstituir({
    id: fila.id,
    eventoId: fila.evento_id,
    localidadId: fila.localidad_id,
    comprador,
    cantidad: Number(fila.cantidad),
    estado: fila.estado,
    valorTotalCop: Number(fila.valor_total_cop),
    descuentoAplicadoCop: Number(fila.descuento_aplicado_cop),
    usoDescuentoSia: Boolean(fila.uso_descuento_sia),
    fechaCreacion: convertirAFecha(fila.fecha_creacion),
    fechaVencimiento: convertirAFecha(fila.fecha_vencimiento),
  });
}

async function bloquearLocalidadYEvento(
  cliente: PoolClient,
  eventoId: string,
  localidadId: string
): Promise<FilaLocalidadBloqueada> {
  const resultado = await cliente.query<FilaLocalidadBloqueada>(
    `SELECT l.id AS localidad_id,
            l.evento_id,
            l.aforo,
            l.precio_cop,
            e.estado AS evento_estado,
            e.fecha_hora_inicio AS evento_fecha_hora_inicio
     FROM localidades l
     INNER JOIN eventos e ON e.id = l.evento_id
     WHERE l.id = $1 AND l.evento_id = $2
     FOR UPDATE OF l`,
    [localidadId, eventoId]
  );

  const fila = resultado.rows[0];
  if (!fila) {
    throw new ErrorNoEncontrado('No se encontró la localidad o el evento especificado.');
  }
  return fila;
}

async function consultarContextoBloqueado(
  cliente: PoolClient,
  fila: FilaLocalidadBloqueada,
  documentoComprador: string,
  ahora: Date
): Promise<ContextoLocalidadBloqueada> {
  const [boletasLoc, reservasLoc, boletasComp, reservasComp, descuentoComp] = await Promise.all([
    cliente.query<FilaConteo>(
      'SELECT COALESCE(COUNT(*), 0)::int AS total FROM boletas WHERE localidad_id = $1',
      [fila.localidad_id]
    ),
    cliente.query<FilaConteo>(
      `SELECT COALESCE(SUM(cantidad), 0)::int AS total
       FROM reservas
       WHERE localidad_id = $1
         AND estado = 'VIGENTE'
         AND fecha_vencimiento > $2`,
      [fila.localidad_id, ahora]
    ),
    cliente.query<FilaConteo>(
      `SELECT COALESCE(COUNT(*), 0)::int AS total
       FROM boletas
       WHERE evento_id = $1 AND comprador_documento = $2`,
      [fila.evento_id, documentoComprador]
    ),
    cliente.query<FilaConteo>(
      `SELECT COALESCE(SUM(cantidad), 0)::int AS total
       FROM reservas
       WHERE evento_id = $1
         AND comprador_documento = $2
         AND estado = 'VIGENTE'
         AND fecha_vencimiento > $3`,
      [fila.evento_id, documentoComprador, ahora]
    ),
    cliente.query<FilaDescuentoUsado>(
      `SELECT EXISTS (
         SELECT 1
         FROM reservas
         WHERE evento_id = $1
           AND comprador_documento = $2
           AND uso_descuento_sia = TRUE
           AND (
             estado = 'CONFIRMADA'
             OR (estado = 'VIGENTE' AND fecha_vencimiento > $3)
           )
       ) AS ya_uso`,
      [fila.evento_id, documentoComprador, ahora]
    ),
  ]);

  return {
    eventoId: fila.evento_id,
    eventoEstado: fila.evento_estado,
    eventoFechaHoraInicio: convertirAFecha(fila.evento_fecha_hora_inicio),
    localidadId: fila.localidad_id,
    localidadAforo: Number(fila.aforo),
    localidadPrecioCop: Number(fila.precio_cop),
    boletasPagadasLocalidad: Number(boletasLoc.rows[0]?.total ?? 0),
    boletasReservadasVigentesLocalidad: Number(reservasLoc.rows[0]?.total ?? 0),
    boletasCompradorEnEvento:
      Number(boletasComp.rows[0]?.total ?? 0) + Number(reservasComp.rows[0]?.total ?? 0),
    yaUsoDescuentoEnEvento: Boolean(descuentoComp.rows[0]?.ya_uso),
  };
}

export class RepositorioReservasPG implements RepositorioReservas {
  constructor(private readonly pool: Pool) {}

  public async ejecutarConBloqueoDeLocalidad<T>(
    eventoId: string,
    localidadId: string,
    documentoComprador: string,
    ahora: Date,
    operacion: OperacionTransaccionalReserva<T>
  ): Promise<T> {
    if (!esUuidValido(eventoId) || !esUuidValido(localidadId)) {
      throw new ErrorNoEncontrado('No se encontró la localidad o el evento especificado.');
    }

    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      const filaLocalidad = await bloquearLocalidadYEvento(cliente, eventoId, localidadId);
      const contexto = await consultarContextoBloqueado(
        cliente,
        filaLocalidad,
        documentoComprador,
        ahora
      );

      const guardarReserva = async (reserva: Reserva): Promise<void> => {
        await cliente.query(SQL_UPSERT_RESERVA, parametrosReserva(reserva));
      };

      const resultado = await operacion(contexto, guardarReserva);
      await cliente.query('COMMIT');
      return resultado;
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }

  public async obtenerPorId(reservaId: string): Promise<Reserva | null> {
    if (!esUuidValido(reservaId)) {
      return null;
    }

    const resultado = await this.pool.query<FilaReserva>(
      'SELECT * FROM reservas WHERE id = $1',
      [reservaId]
    );
    const fila = resultado.rows[0];
    return fila ? reconstruirReservaDesdeFila(fila) : null;
  }

  public async guardar(reserva: Reserva): Promise<void> {
    await this.pool.query(SQL_UPSERT_RESERVA, parametrosReserva(reserva));
  }
}
