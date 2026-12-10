import type { Pago } from '../../dominio/pago';
import type { Reembolso } from '../../dominio/reembolso';
import type { Reserva } from '../../dominio/reserva';

export type EstadoEventoParaPago = 'BORRADOR' | 'PUBLICADO' | 'CANCELADO';

export interface ContextoPagoReserva {
  readonly reserva: Reserva;
  readonly eventoNombre: string;
  readonly eventoEstado: EstadoEventoParaPago;
  readonly eventoFechaHoraInicio: Date;
  readonly localidadNombre: string;
}

export interface ContextoCupoConfirmacionTardia {
  readonly localidadId: string;
  readonly localidadAforo: number;
  readonly boletasPagadasLocalidad: number;
  readonly boletasReservadasVigentesLocalidad: number;
  readonly cupoDisponible: number;
}

export type OperacionConfirmacionTardia<T> = (
  contexto: ContextoCupoConfirmacionTardia
) => Promise<T>;

export interface PagoAprobadoDeEvento {
  readonly pago: Pago;
  readonly compradorDocumento: string;
  readonly compradorCorreo: string;
}
export interface RepositorioPagos {
  obtenerContextoReserva(reservaId: string): Promise<ContextoPagoReserva | null>;
  obtenerPorId(pagoId: string): Promise<Pago | null>;
  obtenerPorReferenciaExterna(referenciaExterna: string): Promise<Pago | null>;
  obtenerUltimoPorReserva(reservaId: string): Promise<Pago | null>;
  existePagoPendienteOAprobado(reservaId: string): Promise<boolean>;
  guardar(pago: Pago): Promise<void>;
  actualizar(pago: Pago): Promise<void>;
  listarAprobadosPorEvento(eventoId: string): Promise<PagoAprobadoDeEvento[]>;
  registrarReembolsoYActualizarPago(reembolso: Reembolso, pagoActualizado?: Pago): Promise<void>;
}

export interface RepositorioPagosConReembolso extends RepositorioPagos {
  guardarReembolso(reembolso: Reembolso): Promise<void>;
  obtenerReembolsoPorPago(pagoId: string): Promise<Reembolso | null>;
  /**
   * Bloquea la localidad en PostgreSQL (SELECT ... FOR UPDATE) y evalúa el cupo disponible
   * real usando exclusivamente el instante `ahora` provisto por el puerto Reloj.
   */
  ejecutarConBloqueoCupoConfirmacionTardia<T>(
    localidadId: string,
    ahora: Date,
    operacion: OperacionConfirmacionTardia<T>
  ): Promise<T>;
}
