import { Organizador } from '../../dominio/organizador';

export interface RepositorioOrganizadores {
  buscarPorCorreo(correo: string): Promise<Organizador | null>;
}