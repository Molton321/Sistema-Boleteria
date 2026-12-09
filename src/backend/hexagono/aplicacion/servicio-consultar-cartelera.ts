import { ErrorNoEncontrado } from '../dominio/errores-dominio';
import {
  ConsultarCartelera,
  EventoCarteleraDTO,
} from '../puertos/entrada/consultar-cartelera';
import { Reloj } from '../puertos/salida/reloj';
import { EventoEnCartelera, RepositorioEventos } from '../puertos/salida/repositorio-eventos';

export interface DependenciasConsultarCartelera {
  readonly repositorioEventos: RepositorioEventos;
  readonly reloj: Reloj;
}

function aDTO({ evento, cupos }: EventoEnCartelera, ahora: Date): EventoCarteleraDTO {
  const cupoPorLocalidad = new Map(cupos.map((cupo) => [cupo.localidadId, cupo.cupoDisponible]));
  return {
    id: evento.id,
    nombre: evento.nombre,
    fechaHoraInicio: evento.fechaHoraInicio.toISOString(),
    lugar: evento.lugar,
    ventaAbierta: evento.fechaHoraInicio.getTime() > ahora.getTime(),
    localidades: evento.localidades.map((localidad) => ({
      id: localidad.id,
      nombre: localidad.nombre,
      aforo: localidad.aforo,
      precioCop: localidad.precioCop,
      cupoDisponible: Math.max(0, cupoPorLocalidad.get(localidad.id) ?? localidad.aforo),
    })),
  };
}

export class ServicioConsultarCartelera implements ConsultarCartelera {
  constructor(private readonly dependencias: DependenciasConsultarCartelera) {}

  async ejecutar(): Promise<EventoCarteleraDTO[]> {
    const ahora = this.dependencias.reloj.ahora();
    const cartelera = await this.dependencias.repositorioEventos.listarCarteleraPublicada(ahora);
    return cartelera.map((eventoEnCartelera) => aDTO(eventoEnCartelera, ahora));
  }

  async obtenerEvento(eventoId: string): Promise<EventoCarteleraDTO> {
    const evento = (await this.ejecutar()).find((candidato) => candidato.id === eventoId);
    if (!evento) {
      throw new ErrorNoEncontrado('El evento no está en la cartelera.');
    }
    return evento;
  }
}
