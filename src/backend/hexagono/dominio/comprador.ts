import { ErrorValidacionDominio } from './errores-dominio';

export type TipoPublico = 'ESTUDIANTE' | 'EGRESADO' | 'PUBLICO_GENERAL';

export const TIPOS_PUBLICO_VALIDOS: readonly TipoPublico[] = [
  'ESTUDIANTE',
  'EGRESADO',
  'PUBLICO_GENERAL',
];

export interface DatosComprador {
  documento: string;
  correo: string;
  celular: string;
  tipoPublico: TipoPublico;
}

const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONGITUD_MIN_DOCUMENTO = 3;
const LONGITUD_MAX_DOCUMENTO = 50;
const LONGITUD_MAX_CORREO = 200;
const LONGITUD_MAX_CELULAR = 30;
const MIN_DIGITOS_CELULAR = 7;
const MAX_DIGITOS_CELULAR = 15;

function validarDocumento(documento: string): string {
  const limpio = documento.trim();
  if (limpio.length < LONGITUD_MIN_DOCUMENTO || limpio.length > LONGITUD_MAX_DOCUMENTO) {
    throw new ErrorValidacionDominio(
      `El documento del comprador debe tener entre ${LONGITUD_MIN_DOCUMENTO} y ${LONGITUD_MAX_DOCUMENTO} caracteres.`
    );
  }
  return limpio;
}

function validarCorreo(correo: string): string {
  const limpio = correo.trim().toLowerCase();
  if (!limpio || limpio.length > LONGITUD_MAX_CORREO || !PATRON_CORREO.test(limpio)) {
    throw new ErrorValidacionDominio('El correo electrónico del comprador no es válido.');
  }
  return limpio;
}

function validarCelular(celular: string): string {
  const limpio = celular.trim();
  const soloDigitos = limpio.replace(/\D/g, '');
  if (
    !limpio ||
    limpio.length > LONGITUD_MAX_CELULAR ||
    soloDigitos.length < MIN_DIGITOS_CELULAR ||
    soloDigitos.length > MAX_DIGITOS_CELULAR
  ) {
    throw new ErrorValidacionDominio(
      `El celular del comprador debe contener entre ${MIN_DIGITOS_CELULAR} y ${MAX_DIGITOS_CELULAR} dígitos.`
    );
  }
  return limpio;
}

function validarTipoPublico(tipoPublico: TipoPublico): TipoPublico {
  if (!TIPOS_PUBLICO_VALIDOS.includes(tipoPublico)) {
    throw new ErrorValidacionDominio(`Tipo de público no reconocido: ${String(tipoPublico)}.`);
  }
  return tipoPublico;
}

export class Comprador {
  public readonly documento: string;
  public readonly correo: string;
  public readonly celular: string;
  public readonly tipoPublico: TipoPublico;

  private constructor(datos: DatosComprador) {
    this.documento = datos.documento;
    this.correo = datos.correo;
    this.celular = datos.celular;
    this.tipoPublico = datos.tipoPublico;
  }

  public static crear(datos: DatosComprador): Comprador {
    return new Comprador({
      documento: validarDocumento(datos.documento),
      correo: validarCorreo(datos.correo),
      celular: validarCelular(datos.celular),
      tipoPublico: validarTipoPublico(datos.tipoPublico),
    });
  }
}
