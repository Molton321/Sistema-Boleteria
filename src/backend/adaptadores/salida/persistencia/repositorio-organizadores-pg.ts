import { Pool } from 'pg';
import { Organizador } from '../../../hexagono/dominio/organizador';
import { RepositorioOrganizadores } from '../../../hexagono/puertos/salida/repositorio-organizadores';

interface FilaOrganizador {
  id: string;
  nombre: string;
  correo: string;
  contrasena_hash: string;
}

export class RepositorioOrganizadoresPG implements RepositorioOrganizadores {
  constructor(private readonly pool: Pool) {}

  async buscarPorCorreo(correo: string): Promise<Organizador | null> {
    const resultado = await this.pool.query<FilaOrganizador>(
      `SELECT id, nombre, correo, contrasena_hash
         FROM organizadores
        WHERE LOWER(correo) = LOWER($1)`,
      [correo.trim()]
    );

    const fila = resultado.rows[0];
    if (!fila) {
      return null;
    }

    return new Organizador({
      id: fila.id,
      nombre: fila.nombre,
      correo: fila.correo,
      hashContrasena: fila.contrasena_hash,
    });
  }
}
