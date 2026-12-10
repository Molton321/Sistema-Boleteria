import { RequestHandler, Router } from 'express';
import { z } from 'zod';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores-dominio';
import { CancelarEvento } from '../../../hexagono/puertos/entrada/cancelar-evento';
import {
  DatosEventoBorradorDTO,
  GestionarEventoBorrador,
} from '../../../hexagono/puertos/entrada/gestionar-evento-borrador';
import { PublicarEvento } from '../../../hexagono/puertos/entrada/publicar-evento';
import { obtenerOrganizadorAutenticado } from './middleware-autenticacion';

const esquemaLocalidad = z.object({
  id: z.string().uuid().optional(),
  nombre: z.string(),
  aforo: z.number(),
  precioCop: z.number(),
});

const esquemaEvento = z.object({
  nombre: z.string(),
  fechaHoraInicio: z.string().datetime({ offset: true }),
  lugar: z.string(),
  localidades: z.array(esquemaLocalidad),
});

function leerEvento(cuerpo: unknown): DatosEventoBorradorDTO {
  const datos = esquemaEvento.safeParse(cuerpo);
  if (!datos.success) {
    throw new ErrorValidacionDominio(
      'Datos del evento incompletos: envíe nombre, fechaHoraInicio (ISO con zona horaria), lugar y localidades con nombre, aforo y precioCop.'
    );
  }
  return { ...datos.data, fechaHoraInicio: new Date(datos.data.fechaHoraInicio) };
}

export interface DependenciasRutasOrganizadorEventos {
  readonly gestionarEventoBorrador: GestionarEventoBorrador;
  readonly publicarEvento: PublicarEvento;
  readonly cancelarEvento: CancelarEvento;
  readonly requiereOrganizador: RequestHandler;
}

/** Rutas administrativas de CU-01, CU-02 y CU-07, montadas en /api/organizador/eventos y protegidas con JWT (EAC-05). */
export function crearRutasOrganizadorEventos(deps: DependenciasRutasOrganizadorEventos): Router {
  const router = Router();
  router.use(deps.requiereOrganizador);

  router.get('/', async (_req, res, next) => {
    try {
      const { organizadorId } = obtenerOrganizadorAutenticado(res);
      res.json(await deps.gestionarEventoBorrador.listarEventosOrganizador(organizadorId));
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const { organizadorId } = obtenerOrganizadorAutenticado(res);
      const evento = await deps.gestionarEventoBorrador.crearBorrador({
        ...leerEvento(req.body),
        organizadorId,
      });
      res.status(201).json(evento);
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const { organizadorId } = obtenerOrganizadorAutenticado(res);
      const evento = await deps.gestionarEventoBorrador.actualizarBorrador({
        ...leerEvento(req.body),
        organizadorId,
        eventoId: req.params.id,
      });
      res.json(evento);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/publicar', async (req, res, next) => {
    try {
      const { organizadorId } = obtenerOrganizadorAutenticado(res);
      res.json(await deps.publicarEvento.publicar({ eventoId: req.params.id, organizadorId }));
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancelar', async (req, res, next) => {
    try {
      const { organizadorId } = obtenerOrganizadorAutenticado(res);
      res.json(await deps.cancelarEvento.cancelar({ eventoId: req.params.id, organizadorId }));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
