import { Router } from 'express';
import { z } from 'zod';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores-dominio';
import { PagarReserva } from '../../../hexagono/puertos/entrada/pagar-reserva';

const esquemaInicioPago = z
  .object({
    urlRetorno: z.string().url().optional(),
    urlConfirmacion: z.string().url().optional(),
  })
  .optional();

const esquemaConfirmacionActiva = z.object({
  proveedor: z.string().trim().min(1),
  referenciaExterna: z.string().trim().min(1),
  estadoReportado: z.enum(['PENDIENTE', 'APROBADO', 'RECHAZADO']).optional(),
});

export function crearRutasPublicasPagos(pagarReserva: PagarReserva): Router {
  const router = Router();

  router.post('/reservas/:id/pagar', async (req, res, next) => {
    try {
      const parsed = esquemaInicioPago.safeParse(req.body);
      if (!parsed.success) {
        throw new ErrorValidacionDominio('Los parámetros de inicio de pago no son válidos.');
      }

      const resultado = await pagarReserva.iniciarPago({
        reservaId: String(req.params.id ?? ''),
        urlRetorno: parsed.data?.urlRetorno,
        urlConfirmacion: parsed.data?.urlConfirmacion,
      });

      res.status(201).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  router.get('/pagos/:id/estado', async (req, res, next) => {
    try {
      const resultado = await pagarReserva.consultarEstadoPago(String(req.params.id ?? ''));
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  router.post('/pagos/confirmar', async (req, res, next) => {
    try {
      const parsed = esquemaConfirmacionActiva.safeParse(req.body);
      if (!parsed.success) {
        throw new ErrorValidacionDominio(
          'Debe indicar proveedor y referenciaExterna para confirmar el pago.'
        );
      }

      const resultado = await pagarReserva.confirmarResultado(parsed.data);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
