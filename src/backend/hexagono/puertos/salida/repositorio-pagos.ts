import type { Pago } from '../../dominio/pago';
import type { Reserva } from '../../dominio/reserva';

export type EstadoEventoParaPago = 'BORRADOR' | 'PUBLICADO' | 'CANCELADO';

export interface ContextoPagoReserva {
  readonly reserva: Reserva;
  readonly eventoNombre: string;
  readonly eventoEstado: EstadoEventoParaPago;
  readonly eventoFechaHoraInicio: Date;
  readonly localidadNombre: string;
}

export interface RepositorioPagos {
  obtenerContextoReserva(reservaId: string): Promise<ContextoPagoReserva | null>;
  obtenerPorId(pagoId: string): Promise<Pago | null>;
  obtenerPorReferenciaExterna(referenciaExterna: string): Promise<Pago | null>;
  obtenerUltimoPorReserva(reservaId: string): Promise<Pago | null>;
  existePagoPendienteOAprobado(reservaId: string): Promise<boolean>;
  guardar(pago: Pago): Promise<void>;
  actualizar(pago: Pago): Promise<void>;
}
