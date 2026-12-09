export interface LocalidadEventoDTO {
  readonly id?: string;
  readonly nombre: string;
  readonly aforo: number;
  readonly precioCop: number;
}

export interface DatosEventoBorradorDTO {
  readonly nombre: string;
  readonly fechaHoraInicio: Date;
  readonly lugar: string;
  readonly localidades: readonly LocalidadEventoDTO[];
}

export interface SolicitudCrearBorrador extends DatosEventoBorradorDTO {
  readonly organizadorId: string;
}

export interface SolicitudActualizarBorrador extends DatosEventoBorradorDTO {
  readonly organizadorId: string;
  readonly eventoId: string;
}

export interface EventoOrganizadorDTO {
  readonly id: string;
  readonly nombre: string;
  readonly fechaHoraInicio: string;
  readonly lugar: string;
  readonly estado: string;
  readonly localidades: readonly Required<LocalidadEventoDTO>[];
}

/** CU-01: lo que el sistema ofrece al Organizador para gestionar eventos en borrador. */
export interface GestionarEventoBorrador {
  crearBorrador(solicitud: SolicitudCrearBorrador): Promise<EventoOrganizadorDTO>;
  actualizarBorrador(solicitud: SolicitudActualizarBorrador): Promise<EventoOrganizadorDTO>;
  listarEventosOrganizador(organizadorId: string): Promise<EventoOrganizadorDTO[]>;
}
