import { Evento } from '../../dominio/evento';

export interface RepositorioEventos {
  guardar(evento: Evento): Promise<void>;
  buscarPorId(eventoId: string): Promise<Evento | null>;
  listarPorOrganizador(organizadorId: string): Promise<Evento[]>;
}
