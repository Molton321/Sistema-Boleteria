export interface BoletaParaNotificacion {
  readonly codigoUnico: string;
  readonly imagenQR: string;
  readonly fechaEmision: string;
}

export interface NotificacionBoletas {
  readonly compradorCorreo: string;
  readonly compradorDocumento: string;
  readonly eventoNombre: string;
  readonly eventoFechaHoraInicio: string;
  readonly localidadNombre: string;
  readonly valorTotalCop: number;
  readonly boletas: readonly BoletaParaNotificacion[];
}

export interface NotificacionReembolsoTardio {
  readonly compradorCorreo: string;
  readonly compradorDocumento: string;
  readonly eventoNombre: string;
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly valorCop: number;
  readonly motivo: string;
}

export interface NotificacionCancelacionEvento {
  readonly compradorCorreo: string;
  readonly compradorDocumento: string;
  readonly eventoNombre: string;
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly valorCop: number;
  readonly motivo: string;
}

export interface ServicioMensajeria {
  enviarBoletas(notificacion: NotificacionBoletas): Promise<void>;
  notificarReembolsoTardio(notificacion: NotificacionReembolsoTardio): Promise<void>;
  notificarCancelacionEvento(notificacion: NotificacionCancelacionEvento): Promise<void>;
}
