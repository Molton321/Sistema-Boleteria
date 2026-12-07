import { Pool } from 'pg';
import { Boleta } from '../../../hexagono/dominio/boleta';
import { RepositorioBoletas } from '../../../hexagono/puertos/salida/repositorio-boletas';

interface FilaBoleta {
  id: string;
  reserva_id: string;
  evento_id: string;
  localidad_id: string;
  comprador_documento: string;
  codigo_unico: string;
  qr_data_url: string;
  fecha_emision: Date;
}

function mapearFilaABoleta(fila: FilaBoleta): Boleta {
  return Boleta.reconstituir({
    id: fila.id,
    reservaId: fila.reserva_id,
    eventoId: fila.evento_id,
    localidadId: fila.localidad_id,
    compradorDocumento: fila.comprador_documento,
    codigoUnico: fila.codigo_unico,
    imagenQR: fila.qr_data_url,
    fechaEmision: new Date(fila.fecha_emision),
  });
}

export class RepositorioBoletasPG implements RepositorioBoletas {
  constructor(private readonly pool: Pool) {}

  public async guardarLote(boletas: readonly Boleta[]): Promise<void> {
    if (boletas.length === 0) {
      return;
    }

    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      for (const boleta of boletas) {
        await cliente.query(
          `INSERT INTO boletas (
             id, reserva_id, evento_id, localidad_id, comprador_documento,
             codigo_unico, qr_data_url, fecha_emision
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            boleta.id,
            boleta.reservaId,
            boleta.eventoId,
            boleta.localidadId,
            boleta.compradorDocumento,
            boleta.codigoUnico,
            boleta.imagenQR,
            boleta.fechaEmision,
          ]
        );
      }
      await cliente.query('COMMIT');
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  }

  public async listarPorReserva(reservaId: string): Promise<Boleta[]> {
    const resultado = await this.pool.query<FilaBoleta>(
      `SELECT id, reserva_id, evento_id, localidad_id, comprador_documento,
              codigo_unico, qr_data_url, fecha_emision
       FROM boletas
       WHERE reserva_id = $1
       ORDER BY fecha_emision ASC, id ASC`,
      [reservaId]
    );
    return resultado.rows.map(mapearFilaABoleta);
  }
}
