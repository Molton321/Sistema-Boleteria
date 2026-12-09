import { crearMiddlewareAutenticacion } from './adaptadores/entrada/http/middleware-autenticacion';
import { crearRutasAutenticacion } from './adaptadores/entrada/http/rutas-autenticacion';
import { crearServidorHttp } from './adaptadores/entrada/http/servidor-http';
import { crearPoolPostgreSQL } from './adaptadores/salida/persistencia/pool-pg';
import { RepositorioOrganizadoresPG } from './adaptadores/salida/persistencia/repositorio-organizadores-pg';
import { AdaptadorJWT } from './adaptadores/salida/seguridad/adaptador-jwt';
import { cargarConfiguracion } from './configuracion/env';
import { crearReloj } from './configuracion/fabrica-reloj';
import { ServicioAutenticarOrganizador } from './hexagono/aplicacion/servicio-autenticar-organizador';

function iniciarAplicacion(): void {
  const config = cargarConfiguracion();
  const pool = crearPoolPostgreSQL(config.databaseUrl);
  const { reloj, relojControlable } = crearReloj(config.clockMode);

  const servicioAutenticacion = new AdaptadorJWT(config.jwtSecret, config.jwtExpiresIn);
  const autenticarOrganizador = new ServicioAutenticarOrganizador(
    new RepositorioOrganizadoresPG(pool),
    servicioAutenticacion
  );
  const requiereOrganizador = crearMiddlewareAutenticacion(servicioAutenticacion);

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
        prefijo: '/api/organizador',
        router: crearRutasAutenticacion({ autenticarOrganizador, requiereOrganizador }),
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
