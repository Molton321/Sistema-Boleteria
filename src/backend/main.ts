import { crearRutasPublicasReservas } from './adaptadores/entrada/http/rutas-publicas-reservas';
import { crearServidorHttp } from './adaptadores/entrada/http/servidor-http';
import { crearPoolPostgreSQL } from './adaptadores/salida/persistencia/pool-pg';
import { RepositorioReservasPG } from './adaptadores/salida/persistencia/repositorio-reservas-pg';
import { AdaptadorSIASimulado } from './adaptadores/salida/sia/adaptador-sia-simulado';
import { cargarConfiguracion } from './configuracion/env';
import { crearReloj } from './configuracion/fabrica-reloj';
import { ServicioReservarBoletas } from './hexagono/aplicacion/servicio-reservar-boletas';

function iniciarAplicacion(): void {
  const config = cargarConfiguracion();
  const pool = crearPoolPostgreSQL(config.databaseUrl);
  const { reloj, relojControlable } = crearReloj(config.clockMode);

  const consultaSIA = new AdaptadorSIASimulado(pool);
  const repositorioReservas = new RepositorioReservasPG(pool);
  const servicioReservarBoletas = new ServicioReservarBoletas({
    repositorioReservas,
    consultaSIA,
    reloj,
  });

  const app = crearServidorHttp({
    corsOrigin: config.corsOrigin,
    clockMode: config.clockMode,
    reloj,
    relojControlable,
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
    rutasAdicionales: [
      {
        prefijo: '/api/reservas',
        router: crearRutasPublicasReservas(servicioReservarBoletas),
      },
    ],
  });

  app.listen(config.port, () => {
    console.log(
      `[boleteria] API escuchando en http://localhost:${config.port} ` +
        `(clock=${config.clockMode}, gateway=${config.paymentGateway}, messaging=${config.messagingProvider})`
    );
  });
}

iniciarAplicacion();
