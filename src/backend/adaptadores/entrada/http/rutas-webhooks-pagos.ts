import { Router } from 'express';
import {
  ErrorNoAutorizado,
  ErrorValidacionDominio,
} from '../../../hexagono/dominio/errores-dominio';
import { EstadoInicialPago } from '../../../hexagono/dominio/pago';
import { ProcesarConfirmacionPago } from '../../../hexagono/puertos/entrada/procesar-confirmacion-pago';
import { PasarelaPago, RegistroPasarelasPago } from '../../../hexagono/puertos/salida/pasarela-pago';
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
  [clave: string]: unknown;
}

interface PasarelaConVerificacionWebhook extends PasarelaPago {
  verificarFirmaWebhook(
    payload: Record<string, unknown>,
    headers?: Record<string, string | string[] | undefined>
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

function extraerReferencia(cuerpo: CuerpoWebhookGenerico): string {
  const candidata =
    cuerpo.referenciaExterna ??
    cuerpo.x_id_invoice ??
    cuerpo.x_ref_payco ??
    cuerpo.data?.transaction?.reference ??
    cuerpo.data?.transaction?.id;
  const texto =
    typeof candidata === 'string' || typeof candidata === 'number'
      ? String(candidata).trim()
      : '';
  if (!texto) {
    throw new ErrorValidacionDominio(
      'El webhook de pago requiere referenciaExterna, x_id_invoice, x_ref_payco o data.transaction.reference.'
    );
  }
  return texto;
}

function extraerEstadoFirmado(
  proveedor: string,
  cuerpo: CuerpoWebhookGenerico
): EstadoInicialPago | undefined {
  if (proveedor === 'epayco' && cuerpo.x_cod_response !== undefined) {
    return traducirCodigoEpayco(String(cuerpo.x_cod_response));
  }
  if (proveedor === 'wompi' && typeof cuerpo.data?.transaction?.status === 'string') {
    return traducirEstadoWompi(cuerpo.data.transaction.status);
  }
  return undefined;
}

export function crearRutasWebhooksPagos(
  procesarConfirmacionPago: ProcesarConfirmacionPago,
  registroPasarelas: RegistroPasarelasPago
): Router {
  const router = Router();

  router.post('/:proveedor', async (req, res, next) => {
    try {
      const proveedor = String(req.params.proveedor ?? '').trim().toLowerCase();
      if (!proveedor) {
        throw new ErrorValidacionDominio('El parámetro proveedor es obligatorio en el webhook.');
      }

      const cuerpo = (req.body ?? {}) as CuerpoWebhookGenerico;
      const pasarela = registroPasarelas.obtenerPorProveedor(proveedor);
      let firmaVerificada = false;

      if (soportaVerificacionFirma(pasarela)) {
        firmaVerificada = pasarela.verificarFirmaWebhook(cuerpo, req.headers);
        if (!firmaVerificada) {
          throw new ErrorNoAutorizado(
            `Firma de webhook inválida o ausente para el proveedor ${proveedor}.`
          );
        }
      }

      const referenciaExterna = extraerReferencia(cuerpo);
      // Solo se confía en el estado del payload si pasó verificación criptográfica;
      // en caso contrario ServicioProcesarConfirmacionPago consultará el estado real al proveedor.
      const estadoReportado = firmaVerificada
        ? extraerEstadoFirmado(proveedor, cuerpo)
        : undefined;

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
