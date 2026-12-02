import { crearServidorHttp } from './adaptadores/entrada/http/servidor-http';
import { crearPoolPostgreSQL } from './adaptadores/salida/persistencia/pool-pg';
import { cargarConfiguracion } from './configuracion/env';

function iniciarAplicacion(): void {
  const config = cargarConfiguracion();
  const pool = crearPoolPostgreSQL(config.databaseUrl);

  const app = crearServidorHttp({
    corsOrigin: config.corsOrigin,
    clockMode: config.clockMode,
    paymentGateway: config.paymentGateway,
    messagingProvider: config.messagingProvider,
    verificarBaseDatos: async () => {
      try {
        await pool.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
  });

  app.listen(config.port, () => {
    console.log(
      `[boleteria] API escuchando en http://localhost:${config.port} ` +
        `(clock=${config.clockMode}, gateway=${config.paymentGateway}, messaging=${config.messagingProvider})`
    );
  });
}

iniciarAplicacion();
