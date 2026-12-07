import type { EstadoInicialPago } from '../../dominio/pago';

export interface SolicitudCobroPasarela {
  readonly reservaId: string;
  readonly valorCop: number;
  readonly descripcion: string;
  readonly compradorDocumento: string;
  readonly compradorCorreo: string;
  readonly compradorCelular: string;
  readonly urlRetorno?: string;
  readonly urlConfirmacion?: string;
}

export interface RespuestaCobroPasarela {
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly estado: EstadoInicialPago;
  readonly urlCheckout?: string;
  readonly mensaje?: string;
}

export interface RespuestaEstadoPasarela {
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly estado: EstadoInicialPago;
  readonly mensaje?: string;
}

export interface SolicitudReembolsoPasarela {
  readonly referenciaExterna: string;
  readonly valorCop: number;
  readonly motivo: string;
}

export interface RespuestaReembolsoPasarela {
  readonly proveedor: string;
  readonly referenciaReembolso: string | null;
  readonly completado: boolean;
  readonly mensaje?: string;
}

export interface PasarelaPago {
  readonly nombreProveedor: string;
  iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<RespuestaCobroPasarela>;
  consultarEstado(referenciaExterna: string): Promise<RespuestaEstadoPasarela>;
  solicitarReembolso(solicitud: SolicitudReembolsoPasarela): Promise<RespuestaReembolsoPasarela>;
}

export interface RegistroPasarelasPago {
  obtenerActiva(): PasarelaPago;
  obtenerPorProveedor(proveedor: string): PasarelaPago;
}
