import { apiRequest } from './api';

export type EstadoPago = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'REEMBOLSADO';

export interface BoletaEmitida {
  readonly boletaId: string;
  readonly codigoUnico: string;
  readonly imagenQR: string;
  readonly fechaEmision: string;
}

export interface ReembolsoRegistradoApi {
  readonly reembolsoId: string;
  readonly proveedor: string;
  readonly referenciaReembolso: string | null;
  readonly valorCop: number;
  readonly motivo: 'CONFIRMACION_TARDIA' | 'CANCELACION_EVENTO';
  readonly estado: 'SOLICITADO' | 'COMPLETADO' | 'FALLIDO';
  readonly fechaSolicitud: string;
}

export interface ResultadoPagoApi {
  readonly pagoId: string;
  readonly reservaId: string;
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly valorCop: number;
  readonly estado: EstadoPago;
  readonly confirmacionTardia?: boolean;
  readonly urlCheckout?: string;
  readonly mensaje?: string;
  readonly boletas: readonly BoletaEmitida[];
  readonly reembolso?: ReembolsoRegistradoApi;
}

export function iniciarPagoReserva(
  reservaId: string,
  opciones?: { urlRetorno?: string; urlConfirmacion?: string }
): Promise<ResultadoPagoApi> {
  return apiRequest<ResultadoPagoApi>(`/reservas/${encodeURIComponent(reservaId)}/pagar`, {
    method: 'POST',
    body: JSON.stringify(opciones ?? {}),
  });
}

export function consultarEstadoPago(pagoId: string): Promise<ResultadoPagoApi> {
  return apiRequest<ResultadoPagoApi>(`/pagos/${encodeURIComponent(pagoId)}/estado`);
}

export function confirmarPagoPorReferencia(datos: {
  proveedor: string;
  referenciaExterna: string;
}): Promise<ResultadoPagoApi> {
  return apiRequest<ResultadoPagoApi>('/pagos/confirmar', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}
