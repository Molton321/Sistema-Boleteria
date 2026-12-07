import { Pool } from 'pg';
import { crearRutasPublicasPagos } from './adaptadores/entrada/http/rutas-publicas-pagos';
import { crearRutasWebhooksPagos } from './adaptadores/entrada/http/rutas-webhooks-pagos';
import { crearServidorHttp } from './adaptadores/entrada/http/servidor-http';
import { crearPoolPostgreSQL } from './adaptadores/salida/persistencia/pool-pg';
import { RepositorioBoletasPG } from './adaptadores/salida/persistencia/repositorio-boletas-pg';
import { RepositorioPagosPG } from './adaptadores/salida/persistencia/repositorio-pagos-pg';
import { AdaptadorGeneradorQR } from './adaptadores/salida/qr/adaptador-generador-qr';
import { cargarConfiguracion } from './configuracion/env';
import {
  crearRegistroPasarelas,
  crearServicioMensajeria,
} from './configuracion/fabrica-adaptadores';
import { crearReloj } from './configuracion/fabrica-reloj';
import { ServicioPagarReserva } from './hexagono/aplicacion/servicio-pagar-reserva';
import { Reserva } from './hexagono/dominio/reserva';
import { RepositorioReservas } from './hexagono/puertos/salida/repositorio-reservas';

function crearRepositorioEstadoReservasPg(pool: Pool): RepositorioReservas {
  return {
    async ejecutarConBloqueoDeLocalidad(): Promise<never> {
      throw new Error('RepositorioReservasPG (SUB-09) aún no conectado en main.ts.');
    },
    async obtenerPorId(): Promise<Reserva | null> {
      return null;
    },
    async guardar(reserva: Reserva): Promise<void> {
      await pool.query('UPDATE reservas SET estado = $2 WHERE id = $1', [
        reserva.id,
        reserva.estado,
      ]);
    },
  };
}

function iniciarAplicacion(): void {
  const config = cargarConfiguracion();
  const pool = crearPoolPostgreSQL(config.databaseUrl);
  const { reloj, relojControlable } = crearReloj(config.clockMode);

  const servicioPagarReserva = new ServicioPagarReserva({
    repositorioPagos: new RepositorioPagosPG(pool),
    repositorioReservas: crearRepositorioEstadoReservasPg(pool),
    repositorioBoletas: new RepositorioBoletasPG(pool),
    registroPasarelas: crearRegistroPasarelas(config.paymentGateway),
    servicioMensajeria: crearServicioMensajeria(config.messagingProvider),
    generadorQR: new AdaptadorGeneradorQR(),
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
      { prefijo: '/api', router: crearRutasPublicasPagos(servicioPagarReserva) },
      { prefijo: '/api/webhooks/pagos', router: crearRutasWebhooksPagos(servicioPagarReserva) },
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
