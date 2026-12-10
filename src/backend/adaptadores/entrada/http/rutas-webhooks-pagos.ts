import { Request, Router } from 'express';
import {
  ErrorNoAutorizado,
  ErrorValidacionDominio,
} from '../../../hexagono/dominio/errores-dominio';
import { EstadoInicialPago } from '../../../hexagono/dominio/pago';
import { ProcesarConfirmacionPago } from '../../../hexagono/puertos/entrada/procesar-confirmacion-pago';
import { PasarelaPago, RegistroPasarelasPago } from '../../../hexagono/puertos/salida/pasarela-pago';
import {
  AdaptadorPasarelaSimulada,
  traducirEstadoSimulada,
} from '../../salida/pasarelas/adaptador-pasarela-simulada';
import { traducirEventoWebhookStripe } from '../../salida/pasarelas/adaptador-stripe-sandbox';

interface CuerpoWebhookPago {
  referenciaExterna?: unknown;
  estado?: unknown;
  type?: unknown;
  data?: {
    object?: Record<string, unknown>;
  };
  [clave: string]: unknown;
}

interface RequestConRawBody extends Request {
  rawBody?: string;
}

interface PasarelaConVerificacionWebhook extends PasarelaPago {
  verificarFirmaWebhook(
    payload: Record<string, unknown>,
    headers?: Record<string, string | string[] | undefined>,
    cuerpoCrudo?: string
  ): boolean;
}

function soportaVerificacionFirma(
  pasarela: PasarelaPago
): pasarela is PasarelaConVerificacionWebhook {
  return (
    'verificarFirmaWebhook' in pasarela &&
    typeof (pasarela as PasarelaConVerificacionWebhook).verificarFirmaWebhook === 'function'
  );
}

function extraerReferencia(proveedor: string, cuerpo: CuerpoWebhookPago): string {
  const objetoStripe = cuerpo.data?.object;
  const candidata =
    proveedor === 'stripe'
      ? objetoStripe?.id ?? objetoStripe?.payment_intent ?? cuerpo.referenciaExterna
      : cuerpo.referenciaExterna;
  const texto =
    typeof candidata === 'string' || typeof candidata === 'number'
      ? String(candidata).trim()
      : '';
  if (!texto) {
    throw new ErrorValidacionDominio(
      'El webhook de pago requiere referenciaExterna (o data.object.id para Stripe).'
    );
  }
  return texto;
}

function extraerEstadoFirmado(
  proveedor: string,
  cuerpo: CuerpoWebhookPago
): EstadoInicialPago | undefined {
  if (proveedor === 'stripe' && typeof cuerpo.type === 'string') {
    return traducirEventoWebhookStripe(cuerpo.type, cuerpo.data?.object);
  }
  if (proveedor === 'simulada' && typeof cuerpo.estado === 'string') {
    return traducirEstadoSimulada(cuerpo.estado);
  }
  return undefined;
}

/** Expone POST /api/webhooks/pagos/:proveedor (stripe y simulada) validando firma criptográfica. */
export function crearRutasWebhooksPagos(
  procesarConfirmacionPago: ProcesarConfirmacionPago,
  registroPasarelas: RegistroPasarelasPago
): Router {
  const router = Router();

  router.post('/:proveedor', async (req: RequestConRawBody, res, next) => {
    try {
      const proveedor = String(req.params.proveedor ?? '').trim().toLowerCase();
      if (!proveedor) {
        throw new ErrorValidacionDominio('El parámetro proveedor es obligatorio en el webhook.');
      }

      const cuerpo = (req.body ?? {}) as CuerpoWebhookPago;
      const pasarela = registroPasarelas.obtenerPorProveedor(proveedor);
      let firmaVerificada = false;

      if (soportaVerificacionFirma(pasarela)) {
        firmaVerificada = pasarela.verificarFirmaWebhook(cuerpo, req.headers, req.rawBody);
        if (!firmaVerificada) {
          throw new ErrorNoAutorizado(
            `Firma de webhook inválida o ausente para el proveedor ${proveedor}.`
          );
        }
      }

      const referenciaExterna = extraerReferencia(proveedor, cuerpo);
      // Solo se confía en el estado del payload si pasó verificación criptográfica;
      // en caso contrario ServicioProcesarConfirmacionPago consultará el estado real al proveedor.
      const estadoReportado = firmaVerificada
        ? extraerEstadoFirmado(proveedor, cuerpo)
        : undefined;

      if (pasarela instanceof AdaptadorPasarelaSimulada && estadoReportado) {
        pasarela.actualizarEstadoTransaccion(referenciaExterna, estadoReportado);
      }

      const resultado = await procesarConfirmacionPago.procesar({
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
