import { Router } from "express";
import { z } from "zod";
import { ErrorValidacionDominio } from "../../../hexagono/dominio/errores-dominio";
import { EstadoInicialPago } from "../../../hexagono/dominio/pago";

/** Acción que registra en la Pasarela Simulada la decisión tomada en su pantalla de checkout. */
export type DecidirPagoSimulado = (
  referenciaExterna: string,
  estado: EstadoInicialPago,
) => void;

const esquemaDecision = z.object({
  estado: z.enum(["APROBADO", "RECHAZADO", "PENDIENTE"]),
});

/**
 * Pantalla de checkout de la Pasarela Simulada (ADR-011, IT-07 / SUB-20).
 * Hace el papel de la página de pago de un proveedor externo: solo cambia el estado de la
 * transacción dentro de la pasarela simulada. El Pago del dominio se actualiza después,
 * cuando el sistema consulta a la pasarela (POST /api/pagos/confirmar).
 */
export function crearRutasPasarelaSimulada(
  decidir: DecidirPagoSimulado,
): Router {
  const router = Router();

  router.post("/:referencia/decision", (req, res, next) => {
    try {
      const parsed = esquemaDecision.safeParse(req.body);
      if (!parsed.success) {
        throw new ErrorValidacionDominio(
          "La decisión debe ser APROBADO, RECHAZADO o PENDIENTE.",
        );
      }
      decidir(req.params.referencia, parsed.data.estado);
      res.json({
        referenciaExterna: req.params.referencia,
        estado: parsed.data.estado,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
