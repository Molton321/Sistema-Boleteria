import { ErrorValidacionDominio } from './errores-dominio';

const LONGITUD_MAX_DOCUMENTO = 50;
const LONGITUD_MIN_CODIGO_UNICO = 16;
const LONGITUD_MAX_CODIGO_UNICO = 120;

export interface DatosBoleta {
  id: string;
  reservaId: string;
  eventoId: string;
  localidadId: string;
  compradorDocumento: string;
  codigoUnico: string;
  imagenQR: string;
  fechaEmision: Date;
}

function validarTextoObligatorio(valor: string, nombreCampo: string, longitudMax?: number): string {
  const limpio = valor.trim();
  if (!limpio) {
    throw new ErrorValidacionDominio(`El campo ${nombreCampo} es obligatorio.`);
  }
  if (longitudMax !== undefined && limpio.length > longitudMax) {
    throw new ErrorValidacionDominio(
      `El campo ${nombreCampo} no puede superar ${longitudMax} caracteres.`
    );
  }
  return limpio;
}

function validarCodigoUnico(codigoUnico: string): string {
  const limpio = validarTextoObligatorio(codigoUnico, 'codigoUnico', LONGITUD_MAX_CODIGO_UNICO);
  if (limpio.length < LONGITUD_MIN_CODIGO_UNICO) {
    throw new ErrorValidacionDominio(
      `El código único de la boleta debe tener al menos ${LONGITUD_MIN_CODIGO_UNICO} caracteres.`
    );
  }
  return limpio;
}

function validarFechaEmision(fecha: Date): Date {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
    throw new ErrorValidacionDominio('La fecha de emisión de la boleta no es válida.');
  }
  return new Date(fecha.getTime());
}

export class Boleta {
  public readonly id: string;
  public readonly reservaId: string;
  public readonly eventoId: string;
  public readonly localidadId: string;
  public readonly compradorDocumento: string;
  public readonly codigoUnico: string;
  public readonly imagenQR: string;
  public readonly fechaEmision: Date;

  private constructor(datos: DatosBoleta) {
    this.id = datos.id;
    this.reservaId = datos.reservaId;
    this.eventoId = datos.eventoId;
    this.localidadId = datos.localidadId;
    this.compradorDocumento = datos.compradorDocumento;
    this.codigoUnico = datos.codigoUnico;
    this.imagenQR = datos.imagenQR;
    this.fechaEmision = datos.fechaEmision;
  }

  public static crear(datos: DatosBoleta): Boleta {
    return Boleta.reconstituir(datos);
  }

  public static reconstituir(datos: DatosBoleta): Boleta {
    return new Boleta({
      id: validarTextoObligatorio(datos.id, 'id'),
      reservaId: validarTextoObligatorio(datos.reservaId, 'reservaId'),
      eventoId: validarTextoObligatorio(datos.eventoId, 'eventoId'),
      localidadId: validarTextoObligatorio(datos.localidadId, 'localidadId'),
      compradorDocumento: validarTextoObligatorio(
        datos.compradorDocumento,
        'compradorDocumento',
        LONGITUD_MAX_DOCUMENTO
      ),
      codigoUnico: validarCodigoUnico(datos.codigoUnico),
      imagenQR: validarTextoObligatorio(datos.imagenQR, 'imagenQR'),
      fechaEmision: validarFechaEmision(datos.fechaEmision),
    });
  }
}
