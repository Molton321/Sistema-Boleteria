import crypto from 'node:crypto';
import { EstadoInicialPago } from '../../../hexagono/dominio/pago';
import {
  PasarelaPago,
  RespuestaCobroPasarela,
  RespuestaEstadoPasarela,
  RespuestaReembolsoPasarela,
  SolicitudCobroPasarela,
  SolicitudReembolsoPasarela,
} from '../../../hexagono/puertos/salida/pasarela-pago';

export interface ConfiguracionPasarelaSimulada {
  readonly defaultStatus: EstadoInicialPago;
  readonly webhookSecret: string;
  readonly frontendUrl: string;
}

interface RegistroTransaccionSimulada {
  readonly referenciaExterna: string;
  readonly reservaId: string;
  readonly valorCop: number;
  estado: EstadoInicialPago;
}

const ESTADOS_VALIDOS: readonly EstadoInicialPago[] = ['APROBADO', 'RECHAZADO', 'PENDIENTE'];

export function traducirEstadoSimulada(estado: string | undefined): EstadoInicialPago {
  const normalizado = (estado ?? '').trim().toUpperCase();
  if (normalizado === 'APROBADO' || normalizado === 'APPROVED' || normalizado === 'PAID') {
    return 'APROBADO';
  }
  if (normalizado === 'RECHAZADO' || normalizado === 'DECLINED' || normalizado === 'FAILED') {
    return 'RECHAZADO';
  }
  return 'PENDIENTE';
}

export function normalizarEstadoInicialSimulada(valor: string | undefined): EstadoInicialPago {
  const normalizado = (valor ?? 'PENDIENTE').trim().toUpperCase() as EstadoInicialPago;
  return ESTADOS_VALIDOS.includes(normalizado) ? normalizado : 'PENDIENTE';
}

export function calcularFirmaWebhookSimulada(
  payload: Record<string, unknown>,
  secreto: string
): string {
  const referencia = String(payload.referenciaExterna ?? '').trim();
  const estado = String(payload.estado ?? '').trim().toUpperCase();
  const base = `${referencia}|${estado}`;
  return crypto.createHmac('sha256', secreto).update(base).digest('hex');
}

function leerHeaderFirma(
  headers?: Record<string, string | string[] | undefined>
): string | undefined {
  if (!headers) {
    return undefined;
  }
  const valor = headers['x-simulada-signature'] ?? headers['X-Simulada-Signature'];
  if (Array.isArray(valor)) {
    return valor[0]?.trim();
  }
  return typeof valor === 'string' ? valor.trim() : undefined;
}

function compararFirmasSeguras(esperada: string, recibida: string): boolean {
  const bufEsperada = Buffer.from(esperada, 'utf8');
  const bufRecibida = Buffer.from(recibida, 'utf8');
  if (bufEsperada.length !== bufRecibida.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufEsperada, bufRecibida);
}

/**
 * Segunda pasarela de pago configurable y respaldo operativo sin internet (ADR-011, R-02).
 * Permite simular resultados deterministas (APROBADO, RECHAZADO, PENDIENTE),
 * verificar webhooks firmados y ejecutar reembolsos trazables.
 */
export class AdaptadorPasarelaSimulada implements PasarelaPago {
  public readonly nombreProveedor = 'simulada';
  private readonly transacciones = new Map<string, RegistroTransaccionSimulada>();

  constructor(private readonly config: ConfiguracionPasarelaSimulada) {}

  public async iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<RespuestaCobroPasarela> {
    const sufijo = crypto.randomBytes(6).toString('hex').toUpperCase();
    const referenciaExterna = `SIM-${solicitud.reservaId.slice(0, 8).toUpperCase()}-${sufijo}`;
    const estado = this.config.defaultStatus;

    this.transacciones.set(referenciaExterna, {
      referenciaExterna,
      reservaId: solicitud.reservaId,
      valorCop: solicitud.valorCop,
      estado,
    });

    const baseFrontend = this.config.frontendUrl.replace(/\/$/, '');
    const parametros = new URLSearchParams({
      referencia: referenciaExterna,
      reservaId: solicitud.reservaId,
      valorCop: String(solicitud.valorCop),
    });
    const urlCheckout = `${baseFrontend}/pasarela-simulada?${parametros.toString()}`;

    return {
      proveedor: this.nombreProveedor,
      referenciaExterna,
      estado,
      urlCheckout,
      mensaje: `Cobro simulado registrado con estado inicial ${estado}.`,
    };
  }

  public async consultarEstado(referenciaExterna: string): Promise<RespuestaEstadoPasarela> {
    const registro = this.transacciones.get(referenciaExterna);
    const estado = registro?.estado ?? this.config.defaultStatus;

    return {
      proveedor: this.nombreProveedor,
      referenciaExterna,
      estado,
      mensaje: registro
        ? `Estado actual en pasarela simulada: ${estado}.`
        : `Referencia no encontrada en memoria; estado por defecto: ${estado}.`,
    };
  }

  public async solicitarReembolso(
    solicitud: SolicitudReembolsoPasarela
  ): Promise<RespuestaReembolsoPasarela> {
    const referenciaReembolso = `REF-SIM-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    console.log(
      `[simulada] Reembolso completado ref=${solicitud.referenciaExterna} valor=${solicitud.valorCop} motivo="${solicitud.motivo}" -> ${referenciaReembolso}`
    );

    return {
      proveedor: this.nombreProveedor,
      referenciaReembolso,
      completado: true,
      mensaje: 'Reembolso procesado exitosamente en Pasarela Simulada.',
    };
  }

  public actualizarEstadoTransaccion(referenciaExterna: string, estado: EstadoInicialPago): void {
    const registro = this.transacciones.get(referenciaExterna);
    if (registro) {
      registro.estado = estado;
    }
  }

  public verificarFirmaWebhook(
    payload: Record<string, unknown>,
    headers?: Record<string, string | string[] | undefined>
  ): boolean {
    const secreto = this.config.webhookSecret.trim();
    if (!secreto) {
      return false;
    }
    const firmaRecibida = leerHeaderFirma(headers);
    if (!firmaRecibida) {
      return false;
    }
    const firmaEsperada = calcularFirmaWebhookSimulada(payload, secreto);
    return compararFirmasSeguras(firmaEsperada, firmaRecibida);
  }
}
