export interface SolicitudPublicarEvento {
  readonly eventoId: string;
  readonly organizadorId: string;
}

export interface ResultadoEvento {
  readonly id: string;
  readonly nombre: string;
  readonly estado: string;
  readonly fechaHoraInicio: string;
}

/** CU-02: lo que el sistema ofrece al Organizador para publicar un evento en la cartelera. */
export interface PublicarEvento {
  publicar(solicitud: SolicitudPublicarEvento): Promise<ResultadoEvento>;
}
