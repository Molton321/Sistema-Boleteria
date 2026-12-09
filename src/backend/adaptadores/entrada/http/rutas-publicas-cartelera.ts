import { Router } from 'express';
import { ConsultarCartelera } from '../../../hexagono/puertos/entrada/consultar-cartelera';

/** Rutas públicas de CU-03 montadas en /api/eventos (sin autenticación). */
export function crearRutasPublicasCartelera(consultarCartelera: ConsultarCartelera): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      res.json(await consultarCartelera.ejecutar());
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      res.json(await consultarCartelera.obtenerEvento(req.params.id));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
