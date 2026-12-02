import cors from 'cors';
import express, { Express } from 'express';
import { middlewareErrores } from './middleware-errores';

export interface OpcionesServidorHttp {
  readonly corsOrigin: string;
  readonly clockMode: string;
  readonly paymentGateway: string;
  readonly messagingProvider: string;
  readonly verificarBaseDatos: () => Promise<boolean>;
}

export function crearServidorHttp(opciones: OpcionesServidorHttp): Express {
  const app = express();

  app.use(cors({ origin: opciones.corsOrigin }));
  app.use(express.json());

  app.get('/api/salud', async (_req, res, next) => {
    try {
      const baseDatosOk = await opciones.verificarBaseDatos();
      res.status(baseDatosOk ? 200 : 503).json({
        estado: baseDatosOk ? 'ok' : 'degradado',
        baseDatos: baseDatosOk ? 'conectada' : 'desconectada',
        clockMode: opciones.clockMode,
        paymentGateway: opciones.paymentGateway,
        messagingProvider: opciones.messagingProvider,
      });
    } catch (error) {
      next(error);
    }
  });

  app.use(middlewareErrores);

  return app;
}
