import crypto from 'node:crypto';
import { Organizador } from '../../../hexagono/dominio/organizador';
import {
  IdentidadOrganizador,
  ServicioAutenticacion,
} from '../../../hexagono/puertos/salida/servicio-autenticacion';

interface CargaToken {
  sub: string;
  correo: string;
  iat: number;
  exp: number;
}

const ENCABEZADO = { alg: 'HS256', typ: 'JWT' } as const;
const SEGUNDOS_POR_UNIDAD: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

function aBase64Url(texto: string): string {
  return Buffer.from(texto, 'utf8').toString('base64url');
}

function duracionEnSegundos(duracion: string): number {
  const coincidencia = /^(\d+)\s*([smhd])$/i.exec(duracion.trim());
  if (!coincidencia) {
    throw new Error(`JWT_EXPIRES_IN inválido: "${duracion}". Use, por ejemplo, 30m, 8h o 1d.`);
  }
  return Number(coincidencia[1]) * SEGUNDOS_POR_UNIDAD[coincidencia[2].toLowerCase()];
}

function scryptAsync(contrasena: string, salt: string, longitud: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(contrasena, salt, longitud, (error, clave) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(clave);
    });
  });
}

function sonIguales(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Implementa ServicioAutenticacion (ADR-009):
 * - Contraseñas en formato `scrypt:<salt>:<hash>`, el mismo que usa el script de datos demo.
 * - Tokens JWT HS256 firmados con JWT_SECRET usando el módulo `crypto` de Node.
 */
export class AdaptadorJWT implements ServicioAutenticacion {
  private readonly duracionSegundos: number;

  constructor(
    private readonly secreto: string,
    duracion: string
  ) {
    if (!secreto) {
      throw new Error('JWT_SECRET es obligatorio para firmar los tokens.');
    }
    this.duracionSegundos = duracionEnSegundos(duracion);
  }

  async verificarContrasena(contrasena: string, hashContrasena: string): Promise<boolean> {
    const [algoritmo, salt, hashHex] = hashContrasena.split(':');
    if (algoritmo !== 'scrypt' || !salt || !hashHex) {
      return false;
    }
    const esperado = Buffer.from(hashHex, 'hex');
    const calculado = await scryptAsync(contrasena, salt, esperado.length);
    return sonIguales(calculado, esperado);
  }

  generarToken(organizador: Organizador): string {
    const ahora = Math.floor(Date.now() / 1000);
    const carga: CargaToken = {
      sub: organizador.id,
      correo: organizador.correo,
      iat: ahora,
      exp: ahora + this.duracionSegundos,
    };
    const contenido = `${aBase64Url(JSON.stringify(ENCABEZADO))}.${aBase64Url(JSON.stringify(carga))}`;
    return `${contenido}.${this.firmar(contenido)}`;
  }

  verificarToken(token: string): IdentidadOrganizador | null {
    const partes = token.split('.');
    if (partes.length !== 3) {
      return null;
    }
    const [encabezadoB64, cargaB64, firma] = partes;
    const contenido = `${encabezadoB64}.${cargaB64}`;
    if (!sonIguales(Buffer.from(firma), Buffer.from(this.firmar(contenido)))) {
      return null;
    }

    try {
      const encabezado = JSON.parse(Buffer.from(encabezadoB64, 'base64url').toString('utf8'));
      const carga = JSON.parse(Buffer.from(cargaB64, 'base64url').toString('utf8')) as CargaToken;
      if (encabezado.alg !== ENCABEZADO.alg) {
        return null;
      }
      if (typeof carga.exp !== 'number' || carga.exp <= Math.floor(Date.now() / 1000)) {
        return null;
      }
      return { organizadorId: carga.sub, correo: carga.correo };
    } catch {
      return null;
    }
  }

  private firmar(contenido: string): string {
    return crypto.createHmac('sha256', this.secreto).update(contenido).digest('base64url');
  }
}
