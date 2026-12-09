import type { TipoPublico } from '../../dominio/comprador';

export type { TipoPublico };

export interface ConsultaSIA {
  consultarPorDocumento(documento: string): Promise<TipoPublico>;
}
