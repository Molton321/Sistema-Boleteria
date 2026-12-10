import { crearMiddlewareAutenticacion } from './adaptadores/entrada/http/middleware-autenticacion';
import { crearRutasAutenticacion } from './adaptadores/entrada/http/rutas-autenticacion';
import { crearRutasOrganizadorEventos } from './adaptadores/entrada/http/rutas-organizador-eventos';
import {
  crearRutasPasarelaSimulada,
  DecidirPagoSimulado,
} from './adaptadores/entrada/http/rutas-pasarela-simulada';
import { crearRutasPublicasCartelera } from './adaptadores/entrada/http/rutas-publicas-cartelera';
import { crearRutasPublicasPagos } from './adaptadores/entrada/http/rutas-publicas-pagos';
import { crearRutasPublicasReservas } from './adaptadores/entrada/http/rutas-publicas-reservas';
import { crearRutasWebhooksPagos } from './adaptadores/entrada/http/rutas-webhooks-pagos';
import { crearServidorHttp } from './adaptadores/entrada/http/servidor-http';
import { AdaptadorPasarelaSimulada } from './adaptadores/salida/pasarelas/adaptador-pasarela-simulada';
import { crearPoolPostgreSQL } from './adaptadores/salida/persistencia/pool-pg';
import { RepositorioBoletasPG } from './adaptadores/salida/persistencia/repositorio-boletas-pg';
import { RepositorioEventosPG } from './adaptadores/salida/persistencia/repositorio-eventos-pg';
import { RepositorioOrganizadoresPG } from './adaptadores/salida/persistencia/repositorio-organizadores-pg';
import { RepositorioPagosPG } from './adaptadores/salida/persistencia/repositorio-pagos-pg';
import { RepositorioReservasPG } from './adaptadores/salida/persistencia/repositorio-reservas-pg';
import { AdaptadorGeneradorQR } from './adaptadores/salida/qr/adaptador-generador-qr';
import { AdaptadorJWT } from './adaptadores/salida/seguridad/adaptador-jwt';
import { AdaptadorSIASimulado } from './adaptadores/salida/sia/adaptador-sia-simulado';
import { cargarConfiguracion } from './configuracion/env';
import {
  crearRegistroPasarelas,
  crearServicioMensajeria,
} from './configuracion/fabrica-adaptadores';
import { crearReloj } from './configuracion/fabrica-reloj';
import { ServicioAutenticarOrganizador } from './hexagono/aplicacion/servicio-autenticar-organizador';
import { ServicioCancelarEvento } from './hexagono/aplicacion/servicio-cancelar-evento';
import { ServicioConsultarCartelera } from './hexagono/aplicacion/servicio-consultar-cartelera';
import { ServicioGestionarEventoBorrador } from './hexagono/aplicacion/servicio-gestionar-evento-borrador';
import { ServicioPagarReserva } from './hexagono/aplicacion/servicio-pagar-reserva';
import { ServicioProcesarConfirmacionPago } from './hexagono/aplicacion/servicio-procesar-confirmacion-pago';
import { ServicioPublicarEvento } from './hexagono/aplicacion/servicio-publicar-evento';
import { ServicioReservarBoletas } from './hexagono/aplicacion/servicio-reservar-boletas';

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
  const repositorioEventos = new RepositorioEventosPG(pool);
  const gestionarEventoBorrador = new ServicioGestionarEventoBorrador({ repositorioEventos });
  const publicarEvento = new ServicioPublicarEvento({ repositorioEventos, reloj });
  const consultarCartelera = new ServicioConsultarCartelera({ repositorioEventos, reloj });

  const consultaSIA = new AdaptadorSIASimulado(pool);
  const repositorioReservas = new RepositorioReservasPG(pool);
  const servicioReservarBoletas = new ServicioReservarBoletas({
    repositorioReservas,
    consultaSIA,
    reloj,
  });

  const registroPasarelas = crearRegistroPasarelas(config.paymentGateway);

  // SUB-20: la pantalla de checkout de la Pasarela Simulada registra aquí la decisión del comprador.
  const decidirPagoSimulado: DecidirPagoSimulado = (referenciaExterna, estado) => {
    const pasarela = registroPasarelas.obtenerPorProveedor('simulada');
    if (pasarela instanceof AdaptadorPasarelaSimulada) {
      pasarela.actualizarEstadoTransaccion(referenciaExterna, estado);
    }
  };
  const repositorioPagos = new RepositorioPagosPG(pool);
  const repositorioBoletas = new RepositorioBoletasPG(pool);
  const servicioMensajeria = crearServicioMensajeria(config.messagingProvider);
  const generadorQR = new AdaptadorGeneradorQR();

  const cancelarEvento = new ServicioCancelarEvento({
    repositorioEventos,
    repositorioPagos,
    registroPasarelas,
    servicioMensajeria,
    reloj,
  });

  const servicioPagarReserva = new ServicioPagarReserva({
    repositorioPagos,
    repositorioReservas,
    repositorioBoletas,
    registroPasarelas,
    servicioMensajeria,
    generadorQR,
    reloj,
  });

  const servicioProcesarConfirmacionPago = new ServicioProcesarConfirmacionPago({
    repositorioPagos,
    repositorioReservas,
    repositorioBoletas,
    registroPasarelas,
    servicioMensajeria,
    generadorQR,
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
        prefijo: '/api/organizador',
        router: crearRutasAutenticacion({ autenticarOrganizador, requiereOrganizador }),
      },
      {
        prefijo: '/api/organizador/eventos',
        router: crearRutasOrganizadorEventos({
          gestionarEventoBorrador,
          publicarEvento,
          cancelarEvento,
          requiereOrganizador,
        }),
      },
      { prefijo: '/api/eventos', router: crearRutasPublicasCartelera(consultarCartelera) },
      {
        prefijo: '/api/reservas',
        router: crearRutasPublicasReservas(servicioReservarBoletas),
      },
      {
        prefijo: '/api',
        router: crearRutasPublicasPagos(servicioPagarReserva, servicioProcesarConfirmacionPago),
      },
      {
        prefijo: '/api/webhooks/pagos',
        router: crearRutasWebhooksPagos(servicioProcesarConfirmacionPago, registroPasarelas),
      },
      { prefijo: '/api/pasarela-simulada', router: crearRutasPasarelaSimulada(decidirPagoSimulado) },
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
