import { Router } from 'express';
import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores-dominio';
import { EstadoInicialPago } from '../../../hexagono/dominio/pago';
import { PagarReserva } from '../../../hexagono/puertos/entrada/pagar-reserva';
import { traducirCodigoEpayco } from '../../salida/pasarelas/adaptador-epayco-sandbox';
import { traducirEstadoWompi } from '../../salida/pasarelas/adaptador-wompi-sandbox';

interface TransaccionWebhookWompi {
  reference?: unknown;
  id?: unknown;
  status?: unknown;
}

interface CuerpoWebhookGenerico {
  referenciaExterna?: unknown;
  estado?: unknown;
  x_id_invoice?: unknown;
  x_ref_payco?: unknown;
  x_cod_response?: unknown;
  data?: {
    transaction?: TransaccionWebhookWompi;
  };
}

function extraerReferencia(cuerpo: CuerpoWebhookGenerico): string {
  const candidata =
    cuerpo.referenciaExterna ??
    cuerpo.x_id_invoice ??
    cuerpo.x_ref_payco ??
    cuerpo.data?.transaction?.reference ??
    cuerpo.data?.transaction?.id;
  const texto = typeof candidata === 'string' || typeof candidata === 'number'
    ? String(candidata).trim()
    : '';
  if (!texto) {
    throw new ErrorValidacionDominio(
      'El webhook de pago requiere referenciaExterna, x_id_invoice, x_ref_payco o data.transaction.reference.'
    );
  }
  return texto;
}

function extraerEstado(
  proveedor: string,
  cuerpo: CuerpoWebhookGenerico
): EstadoInicialPago | undefined {
  if (
    cuerpo.estado === 'PENDIENTE' ||
    cuerpo.estado === 'APROBADO' ||
    cuerpo.estado === 'RECHAZADO'
  ) {
    return cuerpo.estado;
  }

  if (proveedor === 'epayco' && cuerpo.x_cod_response !== undefined) {
    return traducirCodigoEpayco(String(cuerpo.x_cod_response));
  }

  if (proveedor === 'wompi' && typeof cuerpo.data?.transaction?.status === 'string') {
    return traducirEstadoWompi(cuerpo.data.transaction.status);
  }

  return undefined;
}

export function crearRutasWebhooksPagos(pagarReserva: PagarReserva): Router {
  const router = Router();

  router.post('/:proveedor', async (req, res, next) => {
    try {
      const proveedor = String(req.params.proveedor ?? '').trim().toLowerCase();
      if (!proveedor) {
        throw new ErrorValidacionDominio('El parámetro proveedor es obligatorio en el webhook.');
      }

      const cuerpo = (req.body ?? {}) as CuerpoWebhookGenerico;
      const referenciaExterna = extraerReferencia(cuerpo);
      const estadoReportado = extraerEstado(proveedor, cuerpo);

      const resultado = await pagarReserva.confirmarResultado({
        proveedor,
        referenciaExterna,
        estadoReportado,
      });

      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
