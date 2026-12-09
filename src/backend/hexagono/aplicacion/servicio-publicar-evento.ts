import { ErrorNoEncontrado } from '../dominio/errores-dominio';
import {
  PublicarEvento,
  ResultadoEvento,
  SolicitudPublicarEvento,
} from '../puertos/entrada/publicar-evento';
import { Reloj } from '../puertos/salida/reloj';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';

export interface DependenciasPublicarEvento {
  readonly repositorioEventos: RepositorioEventos;
  readonly reloj: Reloj;
}

export class ServicioPublicarEvento implements PublicarEvento {
  constructor(private readonly dependencias: DependenciasPublicarEvento) {}

  async publicar(solicitud: SolicitudPublicarEvento): Promise<ResultadoEvento> {
    const evento = await this.dependencias.repositorioEventos.buscarPorId(solicitud.eventoId);
    if (!evento || evento.organizadorId !== solicitud.organizadorId) {
      throw new ErrorNoEncontrado('El evento no existe.');
    }

    evento.publicar(this.dependencias.reloj.ahora());
    await this.dependencias.repositorioEventos.guardar(evento);

    return {
      id: evento.id,
      nombre: evento.nombre,
      estado: evento.estado,
      fechaHoraInicio: evento.fechaHoraInicio.toISOString(),
    };
  }
}
