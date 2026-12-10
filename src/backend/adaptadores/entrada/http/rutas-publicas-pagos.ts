import { Router } from 'express';
import { z } from 'zod';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores-dominio';
import { PagarReserva } from '../../../hexagono/puertos/entrada/pagar-reserva';
import { ProcesarConfirmacionPago } from '../../../hexagono/puertos/entrada/procesar-confirmacion-pago';

const esquemaInicioPago = z
  .object({
    urlRetorno: z.string().url().optional(),
    urlConfirmacion: z.string().url().optional(),
  })
  .optional();

const esquemaConfirmacionActiva = z.object({
  proveedor: z.string().trim().min(1),
  referenciaExterna: z.string().trim().min(1),
});

export function crearRutasPublicasPagos(
  pagarReserva: PagarReserva,
  procesarConfirmacionPago: ProcesarConfirmacionPago
): Router {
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

      // CU-05 y CU-06 en un solo flujo: si la confirmación llega tarde, ProcesarConfirmacionPago
      // decide con el Reloj si hay cupo o si reembolsa. Nunca se recibe el estado desde el cliente:
      // el servicio lo consulta a la pasarela.
      const resultado = await procesarConfirmacionPago.procesar({
        proveedor: parsed.data.proveedor,
        referenciaExterna: parsed.data.referenciaExterna,
      });
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
