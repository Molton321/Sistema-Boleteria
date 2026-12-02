import { Pool } from 'pg';
import { ConsultaSIA, TipoPublico } from '../../../hexagono/puertos/salida/consulta-sia';

interface FilaSiaPersona {
  es_estudiante: boolean;
  es_egresado: boolean;
}

export class AdaptadorSIASimulado implements ConsultaSIA {
  constructor(private readonly pool: Pool) {}

  async consultarPorDocumento(documento: string): Promise<TipoPublico> {
    const documentoLimpio = documento.trim();
    if (!documentoLimpio) {
      return 'PUBLICO_GENERAL';
    }

    const resultado = await this.pool.query<FilaSiaPersona>(
      'SELECT es_estudiante, es_egresado FROM sia_personas WHERE documento = $1',
      [documentoLimpio]
    );

    const fila = resultado.rows[0];
    if (!fila) {
      return 'PUBLICO_GENERAL';
    }
    if (fila.es_estudiante) {
      return 'ESTUDIANTE';
    }
    if (fila.es_egresado) {
      return 'EGRESADO';
    }
    return 'PUBLICO_GENERAL';
  }
}
