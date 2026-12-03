import { Pool } from 'pg';

export function crearPoolPostgreSQL(databaseUrl: string): Pool {
  return new Pool({
    connectionString: databaseUrl,
  });
}
