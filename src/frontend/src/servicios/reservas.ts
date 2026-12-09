import { apiRequest } from './api';

export type TipoPublico = 'ESTUDIANTE' | 'EGRESADO' | 'PUBLICO_GENERAL';

export interface SolicitudReservaApi {
  eventoId: string;
  localidadId: string;
  cantidad: number;
  documento: string;
  correo: string;
  celular: string;
}

export interface ResultadoReservaApi {
  reservaId: string;
  eventoId: string;
  localidadId: string;
  estado: 'VIGENTE' | 'CONFIRMADA' | 'VENCIDA' | 'ANULADA';
  cantidad: number;
  tipoPublico: TipoPublico;
  precioUnitarioCop: number;
  descuentoAplicadoCop: number;
  usoDescuentoSia: boolean;
  valorTotalCop: number;
  fechaCreacion: string;
  fechaVencimiento: string;
  cupoDisponibleRestante: number;
}

export function crearReservaApi(solicitud: SolicitudReservaApi): Promise<ResultadoReservaApi> {
  return apiRequest<ResultadoReservaApi>('/reservas', {
    method: 'POST',
    body: JSON.stringify(solicitud),
  });
}
