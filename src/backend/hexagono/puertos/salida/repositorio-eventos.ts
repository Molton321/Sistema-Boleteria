import { Evento } from '../../dominio/evento';

export interface CupoLocalidad {
  readonly localidadId: string;
  readonly cupoDisponible: number;
}

/** Evento publicado con el cupo de cada localidad: aforo − boletas pagadas − reservas vigentes en `ahora` (RN-b). */
export interface EventoEnCartelera {
  readonly evento: Evento;
  readonly cupos: readonly CupoLocalidad[];
}

export interface ReservaAnuladaResumen {
  readonly reservaId: string;
  readonly compradorDocumento: string;
  readonly compradorCorreo: string;
}

export interface RepositorioEventos {
  guardar(evento: Evento): Promise<void>;
  buscarPorId(eventoId: string): Promise<Evento | null>;
  listarPorOrganizador(organizadorId: string): Promise<Evento[]>;
  listarCarteleraPublicada(ahora: Date): Promise<EventoEnCartelera[]>;
  cancelarEventoYAnularReservasVigentes(
    eventoId: string,
    ahora: Date
  ): Promise<ReservaAnuladaResumen[]>;
}
