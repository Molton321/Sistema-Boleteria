import nodemailer, { Transporter } from 'nodemailer';
import { ErrorServicioExterno } from '../../../hexagono/dominio/errores-dominio';
import {
  NotificacionBoletas,
  NotificacionCancelacionEvento,
  NotificacionReembolsoTardio,
  ServicioMensajeria,
} from '../../../hexagono/puertos/salida/servicio-mensajeria';

export interface ConfiguracionNodemailer {
  readonly host: string;
  readonly port: number;
  readonly secure: boolean;
  readonly user: string;
  readonly pass: string;
  readonly from: string;
}

interface AdjuntoCorreo {
  readonly filename: string;
  readonly content: Buffer;
  readonly contentType: string;
  readonly cid: string;
}

function extraerBase64DataUrl(dataUrl: string): string {
  const indice = dataUrl.indexOf('base64,');
  return indice >= 0 ? dataUrl.slice(indice + 'base64,'.length) : dataUrl;
}

function construirAdjuntosQR(notificacion: NotificacionBoletas): AdjuntoCorreo[] {
  return notificacion.boletas.map((boleta, indice) => ({
    filename: `boleta-${indice + 1}-${boleta.codigoUnico}.png`,
    content: Buffer.from(extraerBase64DataUrl(boleta.imagenQR), 'base64'),
    contentType: 'image/png',
    cid: `qr-boleta-${indice + 1}@boleteria`,
  }));
}

function construirHtmlBoletas(notificacion: NotificacionBoletas): string {
  const filasBoletas = notificacion.boletas
    .map(
      (boleta, indice) =>
        `<li style="margin-bottom:16px;">
          <strong>Boleta #${indice + 1}:</strong> <code>${boleta.codigoUnico}</code><br/>
          <img src="cid:qr-boleta-${indice + 1}@boleteria" alt="QR ${boleta.codigoUnico}" width="180" height="180" />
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

function construirTransporter(config: ConfiguracionNodemailer): Transporter {
  const auth =
    config.user && config.pass
      ? {
          user: config.user,
          pass: config.pass,
        }
      : undefined;

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth,
  });
}

export class AdaptadorNodemailer implements ServicioMensajeria {
  private readonly transporter: Transporter;

  constructor(private readonly config: ConfiguracionNodemailer) {
    this.transporter = construirTransporter(config);
  }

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
    attachments?: AdjuntoCorreo[];
  }): Promise<void> {
    if (!this.config.host || this.config.host.startsWith('reemplazar_')) {
      throw new ErrorServicioExterno(
        'SMTP_HOST no está configurado con un servidor SMTP válido en .env.'
      );
    }

    try {
      await this.transporter.sendMail({
        from: this.config.from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        attachments: payload.attachments,
      });
    } catch (error) {
      const detalle = error instanceof Error ? error.message : String(error);
      throw new ErrorServicioExterno(`Nodemailer (SMTP) falló al enviar correo: ${detalle}`);
    }
  }
}
