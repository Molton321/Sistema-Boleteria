import { ErrorServicioExterno } from '../../../hexagono/dominio/errores-dominio';
import {
  NotificacionBoletas,
  NotificacionCancelacionEvento,
  NotificacionReembolsoTardio,
  ServicioMensajeria,
} from '../../../hexagono/puertos/salida/servicio-mensajeria';

export interface ConfiguracionResend {
  readonly apiKey: string;
  readonly mailFrom: string;
}

interface AdjuntoResend {
  readonly filename: string;
  readonly content: string;
}

const URL_RESEND_EMAILS = 'https://api.resend.com/emails';

function extraerBase64DataUrl(dataUrl: string): string {
  const indice = dataUrl.indexOf('base64,');
  return indice >= 0 ? dataUrl.slice(indice + 'base64,'.length) : dataUrl;
}

function construirHtmlBoletas(notificacion: NotificacionBoletas): string {
  const filasBoletas = notificacion.boletas
    .map(
      (boleta, indice) =>
        `<li style="margin-bottom:16px;">
          <strong>Boleta #${indice + 1}:</strong> <code>${boleta.codigoUnico}</code><br/>
          <img src="${boleta.imagenQR}" alt="QR ${boleta.codigoUnico}" width="180" height="180" />
        </li>`
    )
    .join('');

  return `
    <h2>Tus boletas — ${notificacion.eventoNombre}</h2>
    <p><strong>Localidad:</strong> ${notificacion.localidadNombre}</p>
    <p><strong>Fecha del evento:</strong> ${notificacion.eventoFechaHoraInicio}</p>
    <p><strong>Documento comprador:</strong> ${notificacion.compradorDocumento}</p>
    <p><strong>Total pagado:</strong> $${notificacion.valorTotalCop.toLocaleString('es-CO')} COP</p>
    <ul>${filasBoletas}</ul>
  `;
}

function construirAdjuntosQR(notificacion: NotificacionBoletas): AdjuntoResend[] {
  return notificacion.boletas.map((boleta, indice) => ({
    filename: `boleta-${indice + 1}-${boleta.codigoUnico}.png`,
    content: extraerBase64DataUrl(boleta.imagenQR),
  }));
}

export class AdaptadorResend implements ServicioMensajeria {
  constructor(private readonly config: ConfiguracionResend) {}

  public async enviarBoletas(notificacion: NotificacionBoletas): Promise<void> {
    await this.enviarCorreo({
      to: notificacion.compradorCorreo,
      subject: `Tus boletas para ${notificacion.eventoNombre}`,
      html: construirHtmlBoletas(notificacion),
      attachments: construirAdjuntosQR(notificacion),
    });
  }

  public async notificarReembolsoTardio(notificacion: NotificacionReembolsoTardio): Promise<void> {
    const html = `
      <h2>Aviso de reembolso automático — ${notificacion.eventoNombre}</h2>
      <p>Tu pago (referencia <code>${notificacion.referenciaExterna}</code> vía <strong>${notificacion.proveedor}</strong>) fue confirmado fuera de vigencia.</p>
      <p><strong>Valor reembolsado:</strong> $${notificacion.valorCop.toLocaleString('es-CO')} COP</p>
      <p><strong>Motivo:</strong> ${notificacion.motivo}</p>
    `;
    await this.enviarCorreo({
      to: notificacion.compradorCorreo,
      subject: `Reembolso automático — ${notificacion.eventoNombre}`,
      html,
    });
  }

  public async notificarCancelacionEvento(
    notificacion: NotificacionCancelacionEvento
  ): Promise<void> {
    const html = `
      <h2>Evento cancelado y reembolso iniciado — ${notificacion.eventoNombre}</h2>
      <p>El evento ha sido cancelado por la organización.</p>
      <p><strong>Medio de reembolso:</strong> ${notificacion.proveedor} (ref. <code>${notificacion.referenciaExterna}</code>)</p>
      <p><strong>Valor:</strong> $${notificacion.valorCop.toLocaleString('es-CO')} COP</p>
      <p><strong>Motivo:</strong> ${notificacion.motivo}</p>
    `;
    await this.enviarCorreo({
      to: notificacion.compradorCorreo,
      subject: `Cancelación de evento — ${notificacion.eventoNombre}`,
      html,
    });
  }

  private async enviarCorreo(payload: {
    to: string;
    subject: string;
    html: string;
    attachments?: AdjuntoResend[];
  }): Promise<void> {
    if (!this.config.apiKey || this.config.apiKey.startsWith('reemplazar_')) {
      throw new ErrorServicioExterno(
        'RESEND_API_KEY no está configurada con una clave válida en .env.'
      );
    }

    const respuesta = await fetch(URL_RESEND_EMAILS, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.config.mailFrom,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        attachments: payload.attachments,
      }),
    });

    if (!respuesta.ok) {
      const detalle = await respuesta.text();
      throw new ErrorServicioExterno(
        `Resend rechazó el envío (HTTP ${respuesta.status}): ${detalle}`
      );
    }
  }
}
