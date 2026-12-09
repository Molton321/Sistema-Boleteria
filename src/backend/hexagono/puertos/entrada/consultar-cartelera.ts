export interface LocalidadCarteleraDTO {
  readonly id: string;
  readonly nombre: string;
  readonly aforo: number;
  readonly precioCop: number;
  readonly cupoDisponible: number;
}

export interface EventoCarteleraDTO {
  readonly id: string;
  readonly nombre: string;
  readonly fechaHoraInicio: string;
  readonly lugar: string;
  readonly ventaAbierta: boolean;
  readonly localidades: readonly LocalidadCarteleraDTO[];
}

/** CU-03: lo que el sistema ofrece al Comprador para ver la cartelera sin registrarse. */
export interface ConsultarCartelera {
  ejecutar(): Promise<EventoCarteleraDTO[]>;
  obtenerEvento(eventoId: string): Promise<EventoCarteleraDTO>;
}
