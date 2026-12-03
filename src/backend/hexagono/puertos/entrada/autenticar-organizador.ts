export interface SolicitudAutenticacion {
  readonly correo: string;
  readonly contrasena: string;
}

export interface ResultadoAutenticacion {
  readonly token: string;
  readonly organizadorId: string;
  readonly nombre: string;
  readonly correo: string;
}

export interface AutenticarOrganizador {
  autenticar(solicitud: SolicitudAutenticacion): Promise<ResultadoAutenticacion>;
}