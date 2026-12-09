import crypto from 'node:crypto';
import { ErrorServicioExterno } from '../../../hexagono/dominio/errores-dominio';
import { EstadoInicialPago } from '../../../hexagono/dominio/pago';
import {
  PasarelaPago,
  RespuestaCobroPasarela,
  RespuestaEstadoPasarela,
  RespuestaReembolsoPasarela,
  SolicitudCobroPasarela,
  SolicitudReembolsoPasarela,
} from '../../../hexagono/puertos/salida/pasarela-pago';

export interface ConfiguracionEpayco {
  readonly publicKey: string;
  readonly privateKey: string;
  readonly pCustIdCliente: string;
  readonly pKey: string;
  readonly testMode: boolean;
  readonly appPublicUrl: string;
  readonly frontendUrl: string;
}

export interface PayloadWebhookEpayco {
  readonly x_ref_payco: string;
  readonly x_transaction_id: string;
  readonly x_amount: string;
  readonly x_currency_code: string;
  readonly x_signature?: string;
  readonly x_cod_response: string | number;
}

interface RespuestaValidacionEpayco {
  readonly success?: boolean;
  readonly data?: {
    readonly x_cod_response?: string | number;
    readonly x_response?: string;
    readonly x_response_reason_text?: string;
  };
}

const URL_VALIDACION_EPAYCO = 'https://secure.epayco.co/validation/v1/reference';
const URL_CHECKOUT_EPAYCO = 'https://checkout.epayco.co/checkout.php';

export function traducirCodigoEpayco(codigo: string | number | undefined): EstadoInicialPago {
  const valor = Number(codigo);
  if (valor === 1) {
    return 'APROBADO';
  }
  if (valor === 2 || valor === 4) {
    return 'RECHAZADO';
  }
  return 'PENDIENTE';
}

export class AdaptadorEpaycoSandbox implements PasarelaPago {
  public readonly nombreProveedor = 'epayco';

  constructor(private readonly config: ConfiguracionEpayco) {}

  public async iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<RespuestaCobroPasarela> {
    const sufijo = crypto.randomBytes(6).toString('hex').toUpperCase();
    const referenciaExterna = `EPAYCO-${solicitud.reservaId.slice(0, 8).toUpperCase()}-${sufijo}`;

    const urlRetorno =
      solicitud.urlRetorno ?? `${this.config.frontendUrl}/pago?reservaId=${solicitud.reservaId}`;
    const urlConfirmacion =
      solicitud.urlConfirmacion ?? `${this.config.appPublicUrl}/api/webhooks/pagos/epayco`;

    const parametros = new URLSearchParams({
      public_key: this.config.publicKey,
      amount: String(solicitud.valorCop),
      currency: 'COP',
      invoice: referenciaExterna,
      name: solicitud.descripcion.slice(0, 120),
      description: solicitud.descripcion.slice(0, 200),
      country: 'CO',
      lang: 'es',
      external: 'false',
      test: this.config.testMode ? 'true' : 'false',
      response: urlRetorno,
      confirmation: urlConfirmacion,
      email_billing: solicitud.compradorCorreo,
      number_doc_billing: solicitud.compradorDocumento,
      mobilephone_billing: solicitud.compradorCelular,
    });

    return {
      proveedor: this.nombreProveedor,
      referenciaExterna,
      estado: 'PENDIENTE',
      urlCheckout: `${URL_CHECKOUT_EPAYCO}?${parametros.toString()}`,
      mensaje: 'Cobro iniciado en ePayco Sandbox. Pendiente de confirmación.',
    };
  }

  public async consultarEstado(referenciaExterna: string): Promise<RespuestaEstadoPasarela> {
    try {
      const respuesta = await fetch(
        `${URL_VALIDACION_EPAYCO}/${encodeURIComponent(referenciaExterna)}`
      );
      if (!respuesta.ok) {
        throw new ErrorServicioExterno(
          `ePayco respondió HTTP ${respuesta.status} al consultar la referencia ${referenciaExterna}.`
        );
      }

      const cuerpo = (await respuesta.json()) as RespuestaValidacionEpayco;
      const estado = traducirCodigoEpayco(cuerpo.data?.x_cod_response);
      return {
        proveedor: this.nombreProveedor,
        referenciaExterna,
        estado,
        mensaje: cuerpo.data?.x_response_reason_text ?? cuerpo.data?.x_response,
      };
    } catch (error) {
      if (error instanceof ErrorServicioExterno) {
        throw error;
      }
      throw new ErrorServicioExterno(
        `No fue posible consultar el estado en ePayco Sandbox para ${referenciaExterna}.`
      );
    }
  }

  public async solicitarReembolso(
    solicitud: SolicitudReembolsoPasarela
  ): Promise<RespuestaReembolsoPasarela> {
    const referenciaReembolso = `REF-EPAYCO-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    console.log(
      `[epayco] Reembolso solicitado (testMode=${this.config.testMode}) ref=${solicitud.referenciaExterna} valor=${solicitud.valorCop} motivo="${solicitud.motivo}" -> ${referenciaReembolso}`
    );

    return {
      proveedor: this.nombreProveedor,
      referenciaReembolso,
      completado: true,
      mensaje: 'Reembolso registrado en ePayco Sandbox.',
    };
  }

  public verificarFirmaWebhook(payload: PayloadWebhookEpayco): boolean {
    if (
      !payload.x_signature ||
      !this.config.pCustIdCliente ||
      !this.config.pKey ||
      !payload.x_ref_payco ||
      !payload.x_transaction_id ||
      !payload.x_amount ||
      !payload.x_currency_code
    ) {
      return false;
    }

    const cadena = [
      this.config.pCustIdCliente,
      this.config.pKey,
      String(payload.x_ref_payco),
      String(payload.x_transaction_id),
      String(payload.x_amount),
      String(payload.x_currency_code),
    ].join('^');

    const esperada = Buffer.from(crypto.createHash('sha256').update(cadena).digest('hex'), 'utf8');
    const recibida = Buffer.from(String(payload.x_signature).trim().toLowerCase(), 'utf8');
    if (esperada.length !== recibida.length) {
      return false;
    }
    return crypto.timingSafeEqual(esperada, recibida);
  }
}
