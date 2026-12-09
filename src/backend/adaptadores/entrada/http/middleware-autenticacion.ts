import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ErrorNoAutorizado } from '../../../hexagono/dominio/errores-dominio';
import {
  IdentidadOrganizador,
  ServicioAutenticacion,
} from '../../../hexagono/puertos/salida/servicio-autenticacion';

/**
 * Protege las rutas administrativas (EAC-05): exige `Authorization: Bearer <token>` válido.
 * Si el token falta o no es válido, responde 401 a través de middleware-errores.
 * Si es válido, deja la identidad en `res.locals.organizador`.
 */
export function crearMiddlewareAutenticacion(
  servicioAutenticacion: ServicioAutenticacion
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const encabezado = req.header('authorization') ?? '';
    const [esquema, token] = encabezado.split(' ');

    if (esquema !== 'Bearer' || !token) {
      next(new ErrorNoAutorizado('Se requiere iniciar sesión como organizador.'));
      return;
    }

    const identidad = servicioAutenticacion.verificarToken(token);
    if (!identidad) {
      next(new ErrorNoAutorizado('La sesión no es válida o ya venció.'));
      return;
    }

    res.locals.organizador = identidad;
    next();
  };
}

export function obtenerOrganizadorAutenticado(res: Response): IdentidadOrganizador {
  return res.locals.organizador as IdentidadOrganizador;
}
