import { Pool } from 'pg';
import { Comprador, TipoPublico } from '../../../hexagono/dominio/comprador';
import {
  ErrorConflictoDominio,
  ErrorNoEncontrado,
} from '../../../hexagono/dominio/errores-dominio';
import { EstadoPago, Pago } from '../../../hexagono/dominio/pago';
import {
  EstadoReembolso,
  MotivoReembolso,
  Reembolso,
} from '../../../hexagono/dominio/reembolso';
import { EstadoReserva, Reserva } from '../../../hexagono/dominio/reserva';
import {
  ContextoPagoReserva,
  EstadoEventoParaPago,
  OperacionConfirmacionTardia,
  PagoAprobadoDeEvento,
  RepositorioPagosConReembolso,
} from '../../../hexagono/puertos/salida/repositorio-pagos';

interface FilaPago {
  id: string;
  reserva_id: string;
  proveedor: string;
  referencia_externa: string;
  valor_cop: number;
  estado: EstadoPago;
  fecha_registro: Date;
  fecha_actualizacion: Date;
}

interface FilaPagoAprobadoEvento extends FilaPago {
  comprador_documento: string;
  comprador_correo: string;
}

interface FilaContextoReserva {
  reserva_id: string;
  evento_id: string;
  localidad_id: string;
  comprador_documento: string;
  comprador_correo: string;
  comprador_celular: string;
  tipo_publico: TipoPublico;
  cantidad: number;
  reserva_estado: EstadoReserva;
  valor_total_cop: number;
  descuento_aplicado_cop: number;
  uso_descuento_sia: boolean;
  fecha_creacion: Date;
  fecha_vencimiento: Date;
  evento_nombre: string;
  evento_estado: EstadoEventoParaPago;
  evento_fecha_hora_inicio: Date;
  localidad_nombre: string;
}

function mapearFilaAPago(fila: FilaPago): Pago {
  return Pago.reconstituir({
    id: fila.id,
    reservaId: fila.reserva_id,
    proveedor: fila.proveedor,
    referenciaExterna: fila.referencia_externa,
    valorCop: Number(fila.valor_cop),
    estado: fila.estado,
    fechaRegistro: new Date(fila.fecha_registro),
    fechaActualizacion: new Date(fila.fecha_actualizacion),
  });
}

function mapearFilaAContexto(fila: FilaContextoReserva): ContextoPagoReserva {
  const comprador = Comprador.crear({
    documento: fila.comprador_documento,
    correo: fila.comprador_correo,
    celular: fila.comprador_celular,
    tipoPublico: fila.tipo_publico,
  });

  const reserva = Reserva.reconstituir({
    id: fila.reserva_id,
    eventoId: fila.evento_id,
    localidadId: fila.localidad_id,
    comprador,
    cantidad: Number(fila.cantidad),
    estado: fila.reserva_estado,
    valorTotalCop: Number(fila.valor_total_cop),
    descuentoAplicadoCop: Number(fila.descuento_aplicado_cop),
    usoDescuentoSia: Boolean(fila.uso_descuento_sia),
    fechaCreacion: new Date(fila.fecha_creacion),
    fechaVencimiento: new Date(fila.fecha_vencimiento),
  });

  return {
    reserva,
    eventoNombre: fila.evento_nombre,
    eventoEstado: fila.evento_estado,
    eventoFechaHoraInicio: new Date(fila.evento_fecha_hora_inicio),
    localidadNombre: fila.localidad_nombre,
  };
}

interface FilaReembolso {
  id: string;
  pago_id: string;
  proveedor: string;
  referencia_reembolso: string | null;
  valor_cop: number;
  motivo: MotivoReembolso;
  estado: EstadoReembolso;
  fecha_solicitud: Date;
}

interface FilaLocalidadBloqueada {
  id: string;
  aforo: number;
}

interface FilaConteo {
  total: number;
}

function mapearFilaAReembolso(fila: FilaReembolso): Reembolso {
  return Reembolso.reconstituir({
    id: fila.id,
    pagoId: fila.pago_id,
    proveedor: fila.proveedor,
    referenciaReembolso: fila.referencia_reembolso,
    valorCop: Number(fila.valor_cop),
    motivo: fila.motivo,
    estado: fila.estado,
    fechaSolicitud: new Date(fila.fecha_solicitud),
  });
}

export class RepositorioPagosPG implements RepositorioPagosConReembolso {
  constructor(private readonly pool: Pool) {}

  public async obtenerContextoReserva(reservaId: string): Promise<ContextoPagoReserva | null> {
    const resultado = await this.pool.query<FilaContextoReserva>(
      `SELECT r.id AS reserva_id,
              r.evento_id,
              r.localidad_id,
              r.comprador_documento,
              r.comprador_correo,
              r.comprador_celular,
              r.tipo_publico,
              r.cantidad,
              r.estado AS reserva_estado,
              r.valor_total_cop,
              r.descuento_aplicado_cop,
              r.uso_descuento_sia,
              r.fecha_creacion,
              r.fecha_vencimiento,
              e.nombre AS evento_nombre,
              e.estado AS evento_estado,
              e.fecha_hora_inicio AS evento_fecha_hora_inicio,
              l.nombre AS localidad_nombre
       FROM reservas r
       INNER JOIN eventos e ON e.id = r.evento_id
       INNER JOIN localidades l ON l.id = r.localidad_id
       WHERE r.id = $1`,
      [reservaId]
    );

    const fila = resultado.rows[0];
    return fila ? mapearFilaAContexto(fila) : null;
  }

  public async obtenerPorId(pagoId: string): Promise<Pago | null> {
    const resultado = await this.pool.query<FilaPago>(
      `SELECT id, reserva_id, proveedor, referencia_externa, valor_cop, estado,
              fecha_registro, fecha_actualizacion
       FROM pagos
       WHERE id = $1`,
      [pagoId]
    );
    return resultado.rows[0] ? mapearFilaAPago(resultado.rows[0]) : null;
  }

  public async obtenerPorReferenciaExterna(referenciaExterna: string): Promise<Pago | null> {
    const resultado = await this.pool.query<FilaPago>(
      `SELECT id, reserva_id, proveedor, referencia_externa, valor_cop, estado,
              fecha_registro, fecha_actualizacion
       FROM pagos
       WHERE referencia_externa = $1`,
      [referenciaExterna]
    );
    return resultado.rows[0] ? mapearFilaAPago(resultado.rows[0]) : null;
  }

  public async obtenerUltimoPorReserva(reservaId: string): Promise<Pago | null> {
    const resultado = await this.pool.query<FilaPago>(
      `SELECT id, reserva_id, proveedor, referencia_externa, valor_cop, estado,
              fecha_registro, fecha_actualizacion
       FROM pagos
       WHERE reserva_id = $1
       ORDER BY fecha_registro DESC
       LIMIT 1`,
      [reservaId]
    );
    return resultado.rows[0] ? mapearFilaAPago(resultado.rows[0]) : null;
  }

  public async existePagoPendienteOAprobado(reservaId: string): Promise<boolean> {
    const resultado = await this.pool.query(
      `SELECT 1
       FROM pagos
       WHERE reserva_id = $1 AND estado IN ('PENDIENTE', 'APROBADO')
       LIMIT 1`,
      [reservaId]
    );
    return resultado.rowCount !== null && resultado.rowCount > 0;
  }

  public async guardar(pago: Pago): Promise<void> {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      await cliente.query('SELECT id FROM reservas WHERE id = $1 FOR UPDATE', [pago.reservaId]);

      if (pago.bloqueaNuevoIntento()) {
        const bloqueo = await cliente.query(
          `SELECT 1
           FROM pagos
           WHERE reserva_id = $1 AND estado IN ('PENDIENTE', 'APROBADO')
           LIMIT 1`,
          [pago.reservaId]
        );
        if (bloqueo.rowCount !== null && bloqueo.rowCount > 0) {
          throw new ErrorConflictoDominio(
            'Ya existe un pago pendiente o aprobado en curso para esta reserva.'
          );
        }
      }

      await cliente.query(
        `INSERT INTO pagos (
           id, reserva_id, proveedor, referencia_externa, valor_cop, estado,
           fecha_registro, fecha_actualizacion
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          pago.id,
          pago.reservaId,
          pago.proveedor,
          pago.referenciaExterna,
          pago.valorCop,
          pago.estado,
          pago.fechaRegistro,
          pago.fechaActualizacion,
        ]
      );
      await cliente.query('COMMIT');
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }

  public async actualizar(pago: Pago): Promise<void> {
    await this.pool.query(
      `UPDATE pagos
       SET estado = $2, fecha_actualizacion = $3
       WHERE id = $1`,
      [pago.id, pago.estado, pago.fechaActualizacion]
    );
  }

  public async guardarReembolso(reembolso: Reembolso): Promise<void> {
    await this.pool.query(
      `INSERT INTO reembolsos (
         id, pago_id, proveedor, referencia_reembolso, valor_cop,
         motivo, estado, fecha_solicitud
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        reembolso.id,
        reembolso.pagoId,
        reembolso.proveedor,
        reembolso.referenciaReembolso,
        reembolso.valorCop,
        reembolso.motivo,
        reembolso.estado,
        reembolso.fechaSolicitud,
      ]
    );
  }

  public async obtenerReembolsoPorPago(pagoId: string): Promise<Reembolso | null> {
    const resultado = await this.pool.query<FilaReembolso>(
      `SELECT id, pago_id, proveedor, referencia_reembolso, valor_cop,
              motivo, estado, fecha_solicitud
       FROM reembolsos
       WHERE pago_id = $1
       ORDER BY fecha_solicitud DESC
       LIMIT 1`,
      [pagoId]
    );
    return resultado.rows[0] ? mapearFilaAReembolso(resultado.rows[0]) : null;
  }

  public async ejecutarConBloqueoCupoConfirmacionTardia<T>(
    localidadId: string,
    ahora: Date,
    operacion: OperacionConfirmacionTardia<T>
  ): Promise<T> {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');

      const resLocalidad = await cliente.query<FilaLocalidadBloqueada>(
        `SELECT id, aforo
         FROM localidades
         WHERE id = $1
         FOR NO KEY UPDATE`,
        [localidadId]
      );
      const filaLocalidad = resLocalidad.rows[0];
      if (!filaLocalidad) {
        throw new ErrorNoEncontrado(`No existe la localidad ${localidadId}.`);
      }

      const resPagadas = await cliente.query<FilaConteo>(
        `SELECT COUNT(*)::int AS total
         FROM boletas
         WHERE localidad_id = $1`,
        [localidadId]
      );
      const resVigentes = await cliente.query<FilaConteo>(
        `SELECT COALESCE(SUM(cantidad), 0)::int AS total
         FROM reservas
         WHERE localidad_id = $1
           AND estado = 'VIGENTE'
           AND fecha_vencimiento > $2`,
        [localidadId, ahora]
      );

      const localidadAforo = Number(filaLocalidad.aforo);
      const boletasPagadasLocalidad = Number(resPagadas.rows[0]?.total ?? 0);
      const boletasReservadasVigentesLocalidad = Number(resVigentes.rows[0]?.total ?? 0);
      const cupoDisponible = Math.max(
        0,
        localidadAforo - boletasPagadasLocalidad - boletasReservadasVigentesLocalidad
      );

      const resultado = await operacion({
        localidadId,
        localidadAforo,
        boletasPagadasLocalidad,
        boletasReservadasVigentesLocalidad,
        cupoDisponible,
      });

      await cliente.query('COMMIT');
      return resultado;
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }

  public async listarAprobadosPorEvento(eventoId: string): Promise<PagoAprobadoDeEvento[]> {
    const resultado = await this.pool.query<FilaPagoAprobadoEvento>(
      `SELECT p.id,
              p.reserva_id,
              p.proveedor,
              p.referencia_externa,
              p.valor_cop,
              p.estado,
              p.fecha_registro,
              p.fecha_actualizacion,
              r.comprador_documento,
              r.comprador_correo
       FROM pagos p
       INNER JOIN reservas r ON r.id = p.reserva_id
       WHERE r.evento_id = $1
         AND p.estado = 'APROBADO'
       ORDER BY p.fecha_registro ASC`,
      [eventoId]
    );

    return resultado.rows.map((fila) => ({
      pago: mapearFilaAPago(fila),
      compradorDocumento: fila.comprador_documento,
      compradorCorreo: fila.comprador_correo,
    }));
  }

  public async registrarReembolsoYActualizarPago(
    reembolso: Reembolso,
    pagoActualizado?: Pago
  ): Promise<void> {
    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      await cliente.query(
        `INSERT INTO reembolsos (
           id, pago_id, proveedor, referencia_reembolso, valor_cop, motivo, estado, fecha_solicitud
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          reembolso.id,
          reembolso.pagoId,
          reembolso.proveedor,
          reembolso.referenciaReembolso,
          reembolso.valorCop,
          reembolso.motivo,
          reembolso.estado,
          reembolso.fechaSolicitud,
        ]
      );

      if (pagoActualizado) {
        await cliente.query(
          `UPDATE pagos
           SET estado = $2, fecha_actualizacion = $3
           WHERE id = $1`,
          [pagoActualizado.id, pagoActualizado.estado, pagoActualizado.fechaActualizacion]
        );
      }

      await cliente.query('COMMIT');
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }
}
