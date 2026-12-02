import type { NextFunction, Request, Response } from 'express';
import { CodigoErrorDominio, ErrorDominio } from '../../../hexagono/dominio/errores/error-dominio';

const MAPA_HTTP_POR_CODIGO: Record<CodigoErrorDominio, number> = {
  VALIDACION: 400,
  NO_AUTORIZADO: 401,
  NO_ENCONTRADO: 404,
  CONFLICTO: 409,
  REGLA_NEGOCIO: 422,
  SERVICIO_EXTERNO: 502,
};

export function middlewareErrores(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (error instanceof ErrorDominio) {
    const status = MAPA_HTTP_POR_CODIGO[error.codigo] ?? 400;
    res.status(status).json({
      error: error.codigo,
      mensaje: error.message,
    });
    return;
  }

  console.error('[http] Error inesperado:', error);
  res.status(500).json({
    error: 'ERROR_INTERNO',
    mensaje: 'Ocurrió un error interno en el servidor.',
  });
}
