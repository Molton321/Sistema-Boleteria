import type { TipoPublico } from '../../dominio/comprador';
import type { EstadoReserva } from '../../dominio/reserva';

export interface SolicitudReserva {
  eventoId: string;
  localidadId: string;
  cantidad: number;
  documento: string;
  correo: string;
  celular: string;
}

export interface ResultadoReserva {
  reservaId: string;
  eventoId: string;
  localidadId: string;
  estado: EstadoReserva;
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

export interface ReservarBoletas {
  ejecutar(solicitud: SolicitudReserva): Promise<ResultadoReserva>;
}
