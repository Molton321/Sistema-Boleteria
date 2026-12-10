export interface SolicitudCancelarEvento {
  readonly eventoId: string;
  readonly organizadorId: string;
}

export interface ResultadoCancelacionEvento {
  readonly eventoId: string;
  readonly estado: 'CANCELADO';
  readonly fechaCancelacion: string;
  readonly reservasAnuladas: number;
  readonly reembolsosProcesados: number;
  readonly reembolsosFallidos: number;
  readonly notificados: number;
  readonly notificacionesFallidas: number;
}

export interface CancelarEvento {
  cancelar(solicitud: SolicitudCancelarEvento): Promise<ResultadoCancelacionEvento>;
}
