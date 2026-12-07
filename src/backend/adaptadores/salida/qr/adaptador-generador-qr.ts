import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { GeneradorQR } from '../../../hexagono/puertos/salida/generador-qr';

const BYTES_ENTROPIA_BOLETA = 16; // 128 bits criptográficos (EAC-05)

export class AdaptadorGeneradorQR implements GeneradorQR {
  public generarCodigoUnico(): string {
    const tokenAleatorio = crypto.randomBytes(BYTES_ENTROPIA_BOLETA).toString('hex').toUpperCase();
    return `BOL-${tokenAleatorio}`;
  }

  public async generarImagenQR(codigoUnico: string): Promise<string> {
    return QRCode.toDataURL(codigoUnico, {
      type: 'image/png',
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 256,
    });
  }
}
