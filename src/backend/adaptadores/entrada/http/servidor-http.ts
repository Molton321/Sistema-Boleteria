import cors from 'cors';
import express, { Express, Router } from 'express';
import { ModoReloj } from '../../../configuracion/env';
import { Reloj } from '../../../hexagono/puertos/salida/reloj';
import { RelojControlable } from '../../salida/reloj/reloj-controlable';
import { crearRutasReloj } from './adaptador-reloj-http';
import { middlewareErrores } from './middleware-errores';

export interface RutaRegistrada {
  readonly prefijo: string;
  readonly router: Router;
}

export interface OpcionesServidorHttp {
  readonly corsOrigin: string;
  readonly clockMode: ModoReloj;
  readonly reloj: Reloj;
  readonly relojControlable: RelojControlable | null;
  readonly paymentGateway: string;
  readonly messagingProvider: string;
  readonly verificarBaseDatos: () => Promise<boolean>;
  readonly rutasAdicionales?: readonly RutaRegistrada[];
}

export function crearServidorHttp(opciones: OpcionesServidorHttp): Express {
  const app = express();

  app.use(cors({ origin: opciones.corsOrigin }));
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/api/salud', async (_req, res, next) => {
    try {
      const baseDatosOk = await opciones.verificarBaseDatos();
      res.status(baseDatosOk ? 200 : 503).json({
        estado: baseDatosOk ? 'ok' : 'degradado',
        baseDatos: baseDatosOk ? 'conectada' : 'desconectada',
        clockMode: opciones.clockMode,
        ahora: opciones.reloj.ahora().toISOString(),
        paymentGateway: opciones.paymentGateway,
        messagingProvider: opciones.messagingProvider,
      });
    } catch (error) {
      next(error);
    }
  });

  app.use(
    '/api/reloj',
    crearRutasReloj({
      modo: opciones.clockMode,
      reloj: opciones.reloj,
      relojControlable: opciones.relojControlable,
    })
  );

  for (const ruta of opciones.rutasAdicionales ?? []) {
    app.use(ruta.prefijo, ruta.router);
  }

  app.use(middlewareErrores);

  return app;
}
