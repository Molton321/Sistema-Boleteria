import { ErrorNoEncontrado } from '../dominio/errores-dominio';
import { DatosEditablesEvento, Evento } from '../dominio/evento';
import { Localidad } from '../dominio/localidad';
import {
  DatosEventoBorradorDTO,
  EventoOrganizadorDTO,
  GestionarEventoBorrador,
  SolicitudActualizarBorrador,
  SolicitudCrearBorrador,
} from '../puertos/entrada/gestionar-evento-borrador';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';

export interface DependenciasGestionarEventoBorrador {
  readonly repositorioEventos: RepositorioEventos;
  readonly generarId?: () => string;
}

function aDTO(evento: Evento): EventoOrganizadorDTO {
  return {
    id: evento.id,
    nombre: evento.nombre,
    fechaHoraInicio: evento.fechaHoraInicio.toISOString(),
    lugar: evento.lugar,
    estado: evento.estado,
    localidades: evento.localidades.map((localidad) => ({
      id: localidad.id,
      nombre: localidad.nombre,
      aforo: localidad.aforo,
      precioCop: localidad.precioCop,
    })),
  };
}

export class ServicioGestionarEventoBorrador implements GestionarEventoBorrador {
  private readonly repositorioEventos: RepositorioEventos;
  private readonly generarId: () => string;

  constructor(dependencias: DependenciasGestionarEventoBorrador) {
    this.repositorioEventos = dependencias.repositorioEventos;
    this.generarId = dependencias.generarId ?? (() => globalThis.crypto.randomUUID());
  }

  async crearBorrador(solicitud: SolicitudCrearBorrador): Promise<EventoOrganizadorDTO> {
    const datos = this.construirDatos(solicitud, new Set());
    const evento = Evento.crearBorrador(this.generarId(), solicitud.organizadorId, datos);
    await this.repositorioEventos.guardar(evento);
    return aDTO(evento);
  }

  async actualizarBorrador(solicitud: SolicitudActualizarBorrador): Promise<EventoOrganizadorDTO> {
    const evento = await this.buscarEventoDelOrganizador(solicitud.eventoId, solicitud.organizadorId);
    const idsExistentes = new Set(evento.localidades.map((localidad) => localidad.id));
    evento.actualizarBorrador(this.construirDatos(solicitud, idsExistentes));
    await this.repositorioEventos.guardar(evento);
    return aDTO(evento);
  }

  async listarEventosOrganizador(organizadorId: string): Promise<EventoOrganizadorDTO[]> {
    const eventos = await this.repositorioEventos.listarPorOrganizador(organizadorId);
    return eventos.map(aDTO);
  }

  private async buscarEventoDelOrganizador(eventoId: string, organizadorId: string): Promise<Evento> {
    const evento = await this.repositorioEventos.buscarPorId(eventoId);
    if (!evento || evento.organizadorId !== organizadorId) {
      throw new ErrorNoEncontrado('El evento no existe.');
    }
    return evento;
  }

  /** Conserva el id de las localidades que ya existían; a las nuevas les asigna uno. */
  private construirDatos(
    datos: DatosEventoBorradorDTO,
    idsExistentes: ReadonlySet<string>
  ): DatosEditablesEvento {
    const localidades = datos.localidades.map(
      (localidad) =>
        new Localidad({
          id: localidad.id && idsExistentes.has(localidad.id) ? localidad.id : this.generarId(),
          nombre: localidad.nombre,
          aforo: localidad.aforo,
          precioCop: localidad.precioCop,
        })
    );
    return {
      nombre: datos.nombre,
      fechaHoraInicio: datos.fechaHoraInicio,
      lugar: datos.lugar,
      localidades,
    };
  }
}
