import { RequestHandler, Router } from 'express';
import { z } from 'zod';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores-dominio';
import { AutenticarOrganizador } from '../../../hexagono/puertos/entrada/autenticar-organizador';
import { obtenerOrganizadorAutenticado } from './middleware-autenticacion';

const esquemaLogin = z.object({
  correo: z.string().trim().min(1),
  contrasena: z.string().min(1),
});

export interface DependenciasRutasAutenticacion {
  readonly autenticarOrganizador: AutenticarOrganizador;
  readonly requiereOrganizador: RequestHandler;
}

/** Rutas montadas en /api/organizador. */
export function crearRutasAutenticacion(deps: DependenciasRutasAutenticacion): Router {
  const router = Router();

  router.post('/login', async (req, res, next) => {
    try {
      const datos = esquemaLogin.safeParse(req.body);
      if (!datos.success) {
        throw new ErrorValidacionDominio('Debe enviar correo y contraseña.');
      }
      const resultado = await deps.autenticarOrganizador.autenticar(datos.data);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  router.get('/sesion', deps.requiereOrganizador, (_req, res) => {
    res.status(200).json(obtenerOrganizadorAutenticado(res));
  });

  return router;
}
