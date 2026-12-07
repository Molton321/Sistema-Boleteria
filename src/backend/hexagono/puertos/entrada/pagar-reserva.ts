import type { EstadoInicialPago, EstadoPago } from '../../dominio/pago';

export interface SolicitudInicioPago {
  readonly reservaId: string;
  readonly urlRetorno?: string;
  readonly urlConfirmacion?: string;
}

export interface SolicitudConfirmacionPago {
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly estadoReportado?: EstadoInicialPago;
}

export interface BoletaEmitidaDto {
  readonly boletaId: string;
  readonly codigoUnico: string;
  readonly imagenQR: string;
  readonly fechaEmision: string;
}

export interface ResultadoPago {
  readonly pagoId: string;
  readonly reservaId: string;
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly valorCop: number;
  readonly estado: EstadoPago;
  readonly urlCheckout?: string;
  readonly mensaje?: string;
  readonly boletas: readonly BoletaEmitidaDto[];
}

export interface PagarReserva {
  iniciarPago(solicitud: SolicitudInicioPago): Promise<ResultadoPago>;
  confirmarResultado(solicitud: SolicitudConfirmacionPago): Promise<ResultadoPago>;
  consultarEstadoPago(pagoId: string): Promise<ResultadoPago>;
}
