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

export interface ConfiguracionStripe {
  readonly secretKey: string;
  readonly publishableKey: string;
  readonly webhookSecret: string;
  readonly currency: string;
  readonly apiBaseUrl: string;
  readonly frontendUrl: string;
}

interface RespuestaSesionStripe {
  readonly id?: string;
  readonly url?: string | null;
  readonly status?: string;
  readonly payment_status?: string;
  readonly payment_intent?: string | { readonly id?: string; readonly status?: string } | null;
  readonly error?: { readonly message?: string };
}

interface RespuestaPaymentIntentStripe {
  readonly id?: string;
  readonly status?: string;
  readonly last_payment_error?: { readonly message?: string } | null;
  readonly error?: { readonly message?: string };
}

interface RespuestaReembolsoStripe {
  readonly id?: string;
  readonly status?: string;
  readonly failure_reason?: string | null;
  readonly error?: { readonly message?: string };
}

export function traducirEstadoSesionStripe(
  paymentStatus?: string,
  sessionStatus?: string
): EstadoInicialPago {
  const pago = (paymentStatus ?? '').trim().toLowerCase();
  const sesion = (sessionStatus ?? '').trim().toLowerCase();

  if (pago === 'paid' || pago === 'no_payment_required') {
    return 'APROBADO';
  }
  if (sesion === 'expired') {
    return 'RECHAZADO';
  }
  return 'PENDIENTE';
}

export function traducirEstadoPaymentIntentStripe(
  status?: string,
  tieneErrorUltimoIntento = false
): EstadoInicialPago {
  const normalizado = (status ?? '').trim().toLowerCase();
  if (normalizado === 'succeeded') {
    return 'APROBADO';
  }
  if (normalizado === 'canceled' || (normalizado === 'requires_payment_method' && tieneErrorUltimoIntento)) {
    return 'RECHAZADO';
  }
  return 'PENDIENTE';
}

export function traducirEventoWebhookStripe(
  tipoEvento: string | undefined,
  objeto?: Record<string, unknown>
): EstadoInicialPago | undefined {
  const tipo = (tipoEvento ?? '').trim().toLowerCase();
  if (
    tipo === 'checkout.session.completed' ||
    tipo === 'checkout.session.async_payment_succeeded'
  ) {
    const paymentStatus = typeof objeto?.payment_status === 'string' ? objeto.payment_status : 'paid';
    return traducirEstadoSesionStripe(paymentStatus, 'complete');
  }
  if (
    tipo === 'checkout.session.expired' ||
    tipo === 'checkout.session.async_payment_failed' ||
    tipo === 'payment_intent.payment_failed' ||
    tipo === 'payment_intent.canceled'
  ) {
    return 'RECHAZADO';
  }
  if (tipo === 'payment_intent.succeeded') {
    return 'APROBADO';
  }
  if (tipo === 'payment_intent.processing') {
    return 'PENDIENTE';
  }
  return undefined;
}

export function calcularFirmaStripeWebhook(
  cuerpoCrudo: string,
  secreto: string,
  timestampSegundos: number
): string {
  const firmado = `${timestampSegundos}.${cuerpoCrudo}`;
  const firma = crypto.createHmac('sha256', secreto).update(firmado, 'utf8').digest('hex');
  return `t=${timestampSegundos},v1=${firma}`;
}

function leerHeaderStripeSignature(
  headers?: Record<string, string | string[] | undefined>
): string | undefined {
  if (!headers) {
    return undefined;
  }
  const valor = headers['stripe-signature'] ?? headers['Stripe-Signature'];
  if (Array.isArray(valor)) {
    return valor[0]?.trim();
  }
  return typeof valor === 'string' ? valor.trim() : undefined;
}

function compararHexSeguro(esperada: string, recibida: string): boolean {
  const bufEsperada = Buffer.from(esperada, 'utf8');
  const bufRecibida = Buffer.from(recibida, 'utf8');
  if (bufEsperada.length !== bufRecibida.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufEsperada, bufRecibida);
}

/**
 * Pasarela de pago principal en Stripe Test Mode (ADR-010, RT-02, EAC-01).
 * Implementa Checkout Sessions en COP, consulta activa, Refund API y verificación Stripe-Signature.
 */
export class AdaptadorStripeSandbox implements PasarelaPago {
  public readonly nombreProveedor = 'stripe';

  constructor(private readonly config: ConfiguracionStripe) {}

  public async iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<RespuestaCobroPasarela> {
    this.validarSecretKeyConfigurada();
    const montoCentavos = Math.round(solicitud.valorCop * 100);
    const baseFrontend = this.config.frontendUrl.replace(/\/$/, '');
    const urlBaseRetorno =
      solicitud.urlRetorno ?? `${baseFrontend}/reservas/${solicitud.reservaId}/pago`;
    const separador = urlBaseRetorno.includes('?') ? '&' : '?';

    const parametros = new URLSearchParams({
      mode: 'payment',
      client_reference_id: solicitud.reservaId,
      customer_email: solicitud.compradorCorreo,
      success_url: `${urlBaseRetorno}${separador}session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: urlBaseRetorno,
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': this.config.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(montoCentavos),
      'line_items[0][price_data][product_data][name]': solicitud.descripcion,
      'metadata[reserva_id]': solicitud.reservaId,
      'metadata[comprador_documento]': solicitud.compradorDocumento,
    });

    const sesion = await this.invocarStripe<RespuestaSesionStripe>(
      '/checkout/sessions',
      'POST',
      parametros
    );
    if (!sesion.id) {
      throw new ErrorServicioExterno('Stripe no devolvió identificador de sesión de Checkout.');
    }

    return {
      proveedor: this.nombreProveedor,
      referenciaExterna: sesion.id,
      estado: traducirEstadoSesionStripe(sesion.payment_status, sesion.status),
      urlCheckout: sesion.url ?? undefined,
      mensaje: 'Sesión de Checkout creada en Stripe Test Mode. Pendiente de pago.',
    };
  }

  public async consultarEstado(referenciaExterna: string): Promise<RespuestaEstadoPasarela> {
    this.validarSecretKeyConfigurada();
    if (referenciaExterna.startsWith('pi_')) {
      const intent = await this.invocarStripe<RespuestaPaymentIntentStripe>(
        `/payment_intents/${encodeURIComponent(referenciaExterna)}`,
        'GET'
      );
      return {
        proveedor: this.nombreProveedor,
        referenciaExterna,
        estado: traducirEstadoPaymentIntentStripe(intent.status, Boolean(intent.last_payment_error)),
        mensaje: intent.last_payment_error?.message ?? intent.status,
      };
    }

    const sesion = await this.invocarStripe<RespuestaSesionStripe>(
      `/checkout/sessions/${encodeURIComponent(referenciaExterna)}?expand[]=payment_intent`,
      'GET'
    );
    return {
      proveedor: this.nombreProveedor,
      referenciaExterna,
      estado: traducirEstadoSesionStripe(sesion.payment_status, sesion.status),
      mensaje: sesion.payment_status ?? sesion.status,
    };
  }

  public async solicitarReembolso(
    solicitud: SolicitudReembolsoPasarela
  ): Promise<RespuestaReembolsoPasarela> {
    this.validarSecretKeyConfigurada();
    const paymentIntentId = await this.resolverPaymentIntentId(solicitud.referenciaExterna);
    if (!paymentIntentId) {
      return {
        proveedor: this.nombreProveedor,
        referenciaReembolso: null,
        completado: false,
        mensaje: `No se encontró payment_intent asociado a ${solicitud.referenciaExterna} en Stripe.`,
      };
    }

    const parametros = new URLSearchParams({
      payment_intent: paymentIntentId,
      amount: String(Math.round(solicitud.valorCop * 100)),
      reason: 'requested_by_customer',
      'metadata[motivo]': solicitud.motivo,
    });

    const reembolso = await this.invocarStripe<RespuestaReembolsoStripe>(
      '/refunds',
      'POST',
      parametros
    );
    const completado = reembolso.status === 'succeeded' || reembolso.status === 'pending';

    return {
      proveedor: this.nombreProveedor,
      referenciaReembolso: reembolso.id ?? null,
      completado,
      mensaje: reembolso.failure_reason ?? reembolso.status ?? 'Reembolso solicitado en Stripe.',
    };
  }

  public verificarFirmaWebhook(
    payload: Record<string, unknown>,
    headers?: Record<string, string | string[] | undefined>,
    cuerpoCrudo?: string
  ): boolean {
    const secreto = this.config.webhookSecret.trim();
    if (!secreto) {
      return false;
    }
    const header = leerHeaderStripeSignature(headers);
    if (!header) {
      return false;
    }

    const partes = header.split(',').map((segmento) => segmento.trim());
    const timestamp = partes.find((p) => p.startsWith('t='))?.slice(2);
    const firmasV1 = partes.filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
    if (!timestamp || firmasV1.length === 0) {
      return false;
    }

    const textoBase = cuerpoCrudo ?? JSON.stringify(payload);
    const esperada = crypto
      .createHmac('sha256', secreto)
      .update(`${timestamp}.${textoBase}`, 'utf8')
      .digest('hex');

    return firmasV1.some((recibida) => compararHexSeguro(esperada, recibida));
  }

  private async resolverPaymentIntentId(referenciaExterna: string): Promise<string | null> {
    if (referenciaExterna.startsWith('pi_')) {
      return referenciaExterna;
    }
    const sesion = await this.invocarStripe<RespuestaSesionStripe>(
      `/checkout/sessions/${encodeURIComponent(referenciaExterna)}`,
      'GET'
    );
    if (typeof sesion.payment_intent === 'string') {
      return sesion.payment_intent;
    }
    return sesion.payment_intent?.id ?? null;
  }

  private validarSecretKeyConfigurada(): void {
    const clave = this.config.secretKey.trim();
    if (!clave || clave.startsWith('reemplazar_')) {
      throw new ErrorServicioExterno(
        'STRIPE_SECRET_KEY no está configurada con una llave válida de Stripe Test Mode.'
      );
    }
  }

  private async invocarStripe<T extends { readonly error?: { readonly message?: string } }>(
    ruta: string,
    metodo: 'GET' | 'POST',
    parametros?: URLSearchParams
  ): Promise<T> {
    const url = `${this.config.apiBaseUrl.replace(/\/$/, '')}${ruta}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.config.secretKey}`,
    };
    let body: string | undefined;
    if (metodo === 'POST' && parametros) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = parametros.toString();
    }

    try {
      const respuesta = await fetch(url, { method: metodo, headers, body });
      const datos = (await respuesta.json()) as T;
      if (!respuesta.ok) {
        throw new ErrorServicioExterno(
          `Stripe Test Mode respondió HTTP ${respuesta.status}: ${datos.error?.message ?? 'Error en pasarela.'}`
        );
      }
      return datos;
    } catch (error) {
      if (error instanceof ErrorServicioExterno) {
        throw error;
      }
      throw new ErrorServicioExterno(
        `No fue posible comunicarse con Stripe Test Mode en ${ruta}.`
      );
    }
  }
}
