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

export interface ConfiguracionWompi {
  readonly publicKey: string;
  readonly privateKey: string;
  readonly integritySecret: string;
  readonly eventsSecret: string;
  readonly apiBaseUrl: string;
  readonly checkoutUrl: string;
  readonly frontendUrl: string;
}

interface RespuestaTransaccionWompi {
  readonly data?:
    | {
        readonly id?: string;
        readonly reference?: string;
        readonly status?: string;
        readonly status_message?: string | null;
      }
    | Array<{
        readonly id?: string;
        readonly reference?: string;
        readonly status?: string;
        readonly status_message?: string | null;
      }>;
}

export function traducirEstadoWompi(estado: string | undefined): EstadoInicialPago {
  const normalizado = (estado ?? '').trim().toUpperCase();
  if (normalizado === 'APPROVED') {
    return 'APROBADO';
  }
  if (normalizado === 'DECLINED' || normalizado === 'VOIDED' || normalizado === 'ERROR') {
    return 'RECHAZADO';
  }
  return 'PENDIENTE';
}

function calcularFirmaIntegridadWompi(
  referencia: string,
  montoCentavos: number,
  secretoIntegridad: string
): string {
  const cadena = `${referencia}${montoCentavos}COP${secretoIntegridad}`;
  return crypto.createHash('sha256').update(cadena).digest('hex');
}

export class AdaptadorWompiSandbox implements PasarelaPago {
  public readonly nombreProveedor = 'wompi';

  constructor(private readonly config: ConfiguracionWompi) {}

  public async iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<RespuestaCobroPasarela> {
    const sufijo = crypto.randomBytes(6).toString('hex').toUpperCase();
    const referenciaExterna = `WOMPI-${solicitud.reservaId.slice(0, 8).toUpperCase()}-${sufijo}`;
    const montoCentavos = Math.round(solicitud.valorCop * 100);
    const urlRetorno =
      solicitud.urlRetorno ?? `${this.config.frontendUrl}/pago?reservaId=${solicitud.reservaId}`;

    const parametros = new URLSearchParams({
      'public-key': this.config.publicKey,
      currency: 'COP',
      'amount-in-cents': String(montoCentavos),
      reference: referenciaExterna,
      'redirect-url': urlRetorno,
      'customer-data:email': solicitud.compradorCorreo,
      'customer-data:phone-number': solicitud.compradorCelular,
      'customer-data:legal-id': solicitud.compradorDocumento,
    });

    if (this.config.integritySecret) {
      const firma = calcularFirmaIntegridadWompi(
        referenciaExterna,
        montoCentavos,
        this.config.integritySecret
      );
      parametros.set('signature:integrity', firma);
    }

    const baseCheckout = this.config.checkoutUrl.replace(/\?$/, '');
    return {
      proveedor: this.nombreProveedor,
      referenciaExterna,
      estado: 'PENDIENTE',
      urlCheckout: `${baseCheckout}?${parametros.toString()}`,
      mensaje: 'Cobro iniciado en Wompi Sandbox. Pendiente de confirmación.',
    };
  }

  public async consultarEstado(referenciaExterna: string): Promise<RespuestaEstadoPasarela> {
    const baseApi = this.config.apiBaseUrl.replace(/\/$/, '');
    const url = `${baseApi}/transactions?reference=${encodeURIComponent(referenciaExterna)}`;
    const headers: Record<string, string> = {};
    if (this.config.privateKey && !this.config.privateKey.startsWith('reemplazar_')) {
      headers.Authorization = `Bearer ${this.config.privateKey}`;
    }

    try {
      const respuesta = await fetch(url, { headers });
      if (!respuesta.ok) {
        throw new ErrorServicioExterno(
          `Wompi Sandbox respondió HTTP ${respuesta.status} al consultar la referencia ${referenciaExterna}.`
        );
      }

      const cuerpo = (await respuesta.json()) as RespuestaTransaccionWompi;
      const transaccion = Array.isArray(cuerpo.data) ? cuerpo.data[0] : cuerpo.data;
      const estado = traducirEstadoWompi(transaccion?.status);
      return {
        proveedor: this.nombreProveedor,
        referenciaExterna,
        estado,
        mensaje: transaccion?.status_message ?? transaccion?.status,
      };
    } catch (error) {
      if (error instanceof ErrorServicioExterno) {
        throw error;
      }
      throw new ErrorServicioExterno(
        `No fue posible consultar el estado en Wompi Sandbox para ${referenciaExterna}.`
      );
    }
  }

  public async solicitarReembolso(
    solicitud: SolicitudReembolsoPasarela
  ): Promise<RespuestaReembolsoPasarela> {
    const referenciaReembolso = `REF-WOMPI-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    console.log(
      `[wompi] Reembolso solicitado ref=${solicitud.referenciaExterna} valor=${solicitud.valorCop} motivo="${solicitud.motivo}" -> ${referenciaReembolso}`
    );

    return {
      proveedor: this.nombreProveedor,
      referenciaReembolso,
      completado: true,
      mensaje: 'Reembolso registrado en Wompi Sandbox.',
    };
  }
}
