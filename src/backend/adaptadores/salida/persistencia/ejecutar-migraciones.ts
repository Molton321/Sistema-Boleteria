import fs from 'node:fs/promises';
import path from 'node:path';
import { cargarConfiguracion } from '../../../configuracion/env';
import { crearPoolPostgreSQL } from './pool-pg';

async function ejecutarMigraciones(): Promise<void> {
  const config = cargarConfiguracion();
  const pool = crearPoolPostgreSQL(config.databaseUrl);
  const carpetaMigraciones = path.resolve(__dirname, 'migraciones');

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS historial_migraciones (
        archivo VARCHAR(255) PRIMARY KEY,
        aplicada_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const archivos = (await fs.readdir(carpetaMigraciones))
      .filter((nombre) => nombre.endsWith('.sql'))
      .sort();

    for (const archivo of archivos) {
      const yaAplicada = await pool.query(
        'SELECT 1 FROM historial_migraciones WHERE archivo = $1',
        [archivo]
      );
      if (yaAplicada.rowCount && yaAplicada.rowCount > 0) {
        console.log(`[migraciones] Omitida (ya aplicada): ${archivo}`);
        continue;
      }

      const sql = await fs.readFile(path.join(carpetaMigraciones, archivo), 'utf-8');
      const cliente = await pool.connect();
      try {
        await cliente.query('BEGIN');
        await cliente.query(sql);
        await cliente.query(
          'INSERT INTO historial_migraciones (archivo) VALUES ($1)',
          [archivo]
        );
        await cliente.query('COMMIT');
        console.log(`[migraciones] Aplicada: ${archivo}`);
      } catch (error) {
        await cliente.query('ROLLBACK');
        throw error;
      } finally {
        cliente.release();
      }
    }
  } finally {
    await pool.end();
  }
}

ejecutarMigraciones().catch((error) => {
  console.error('[migraciones] Error aplicando migraciones:', error);
  process.exit(1);
});
