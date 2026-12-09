import { ErrorCredencialesInvalidas } from '../dominio/errores-dominio';
import {
  AutenticarOrganizador,
  ResultadoAutenticacion,
  SolicitudAutenticacion,
} from '../puertos/entrada/autenticar-organizador';
import { RepositorioOrganizadores } from '../puertos/salida/repositorio-organizadores';
import { ServicioAutenticacion } from '../puertos/salida/servicio-autenticacion';

export class ServicioAutenticarOrganizador implements AutenticarOrganizador {
  constructor(
    private readonly repositorioOrganizadores: RepositorioOrganizadores,
    private readonly servicioAutenticacion: ServicioAutenticacion,
  ) {}

  async autenticar(solicitud: SolicitudAutenticacion): Promise<ResultadoAutenticacion> {
    const correo = solicitud.correo.trim().toLowerCase();
    const organizador = await this.repositorioOrganizadores.buscarPorCorreo(correo);
    if (!organizador) {
      throw new ErrorCredencialesInvalidas();
    }

    const contrasenaValida = await this.servicioAutenticacion.verificarContrasena(
      solicitud.contrasena,
      organizador.hashContrasena,
    );
    if (!contrasenaValida) {
      throw new ErrorCredencialesInvalidas();
    }

    return {
      token: this.servicioAutenticacion.generarToken(organizador),
      organizadorId: organizador.id,
      nombre: organizador.nombre,
      correo: organizador.correo,
    };
  }
}