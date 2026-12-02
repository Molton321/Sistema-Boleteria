import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { ModoReloj } from '../../../configuracion/env';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores/error-dominio';
import { Reloj } from '../../../hexagono/puertos/salida/reloj';
import { RelojControlable } from '../../salida/reloj/reloj-controlable';

const esquemaAdelantar = z.object({
  minutos: z.number().positive(),
});

const esquemaFijar = z.object({
  fechaIso: z.string().min(1),
});

export interface DependenciasAdaptadorRelojHttp {
  readonly modo: ModoReloj;
  readonly reloj: Reloj;
  readonly relojControlable: RelojControlable | null;
}

function responderModoNoControlable(res: Response): void {
  res.status(403).json({
    error: 'RELOJ_NO_CONTROLABLE',
    mensaje: 'El reloj solo puede modificarse cuando CLOCK_MODE=controllable.',
  });
}

export function crearRutasReloj(deps: DependenciasAdaptadorRelojHttp): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    res.json({
      modo: deps.modo,
      ahora: deps.reloj.ahora().toISOString(),
    });
  });

  router.post('/adelantar', (req: Request, res: Response, next) => {
    if (!deps.relojControlable) {
      responderModoNoControlable(res);
      return;
    }
    try {
      const parsed = esquemaAdelantar.safeParse(req.body);
      if (!parsed.success) {
        throw new ErrorValidacionDominio('Debe indicar "minutos" como un número positivo.');
      }
      const nuevaFecha = deps.relojControlable.adelantarMinutos(parsed.data.minutos);
      res.json({ modo: deps.modo, ahora: nuevaFecha.toISOString() });
    } catch (error) {
      next(error);
    }
  });

  router.post('/fijar', (req: Request, res: Response, next) => {
    if (!deps.relojControlable) {
      responderModoNoControlable(res);
      return;
    }
    try {
      const parsed = esquemaFijar.safeParse(req.body);
      if (!parsed.success) {
        throw new ErrorValidacionDominio('Debe indicar "fechaIso" en formato ISO-8601.');
      }
      const nuevaFecha = deps.relojControlable.fijarFecha(new Date(parsed.data.fechaIso));
      res.json({ modo: deps.modo, ahora: nuevaFecha.toISOString() });
    } catch (error) {
      next(error);
    }
  });

  router.post('/reiniciar', (_req: Request, res: Response) => {
    if (!deps.relojControlable) {
      responderModoNoControlable(res);
      return;
    }
    const nuevaFecha = deps.relojControlable.reiniciar();
    res.json({ modo: deps.modo, ahora: nuevaFecha.toISOString() });
  });

  return router;
}
