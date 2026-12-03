import { Organizador } from '../../dominio/organizador';

export interface IdentidadOrganizador {
  readonly organizadorId: string;
  readonly correo: string;
}

export interface ServicioAutenticacion {
  verificarContrasena(contrasena: string, hashContrasena: string): Promise<boolean>;
  generarToken(organizador: Organizador): string;
  verificarToken(token: string): IdentidadOrganizador | null;
}