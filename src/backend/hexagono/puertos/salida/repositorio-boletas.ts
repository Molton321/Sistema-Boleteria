import type { Boleta } from '../../dominio/boleta';

export interface RepositorioBoletas {
  guardarLote(boletas: readonly Boleta[]): Promise<void>;
  listarPorReserva(reservaId: string): Promise<Boleta[]>;
}
