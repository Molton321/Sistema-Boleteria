import { ErrorValidacionDominio } from './errores-dominio';

export type EstadoReembolso = 'SOLICITADO' | 'COMPLETADO' | 'FALLIDO';

export type MotivoReembolso = 'CANCELACION_EVENTO' | 'CONFIRMACION_TARDIA';

export const MOTIVOS_REEMBOLSO_VALIDOS: readonly MotivoReembolso[] = [
  'CANCELACION_EVENTO',
  'CONFIRMACION_TARDIA',
];

export const ESTADOS_REEMBOLSO_VALIDOS: readonly EstadoReembolso[] = [
  'SOLICITADO',
  'COMPLETADO',
  'FALLIDO',
];

const LONGITUD_MAX_PROVEEDOR = 60;
const LONGITUD_MAX_REFERENCIA = 150;

export interface DatosReembolso {
  readonly id: string;
  readonly pagoId: string;
  readonly proveedor: string;
  readonly referenciaReembolso: string | null;
  readonly valorCop: number;
  readonly motivo: MotivoReembolso;
  readonly estado: EstadoReembolso;
  readonly fechaSolicitud: Date;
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

function validarReferenciaOpcional(valor: string | null): string | null {
  if (valor === null) {
    return null;
  }
  const limpio = valor.trim();
  if (!limpio) {
    return null;
  }
  if (limpio.length > LONGITUD_MAX_REFERENCIA) {
    throw new ErrorValidacionDominio(
      `El campo referenciaReembolso no puede superar ${LONGITUD_MAX_REFERENCIA} caracteres.`
    );
  }
  return limpio;
}

function validarValorCop(valorCop: number): void {
  if (!Number.isInteger(valorCop) || valorCop < 0) {
    throw new ErrorValidacionDominio(
      'El valor del reembolso en COP debe ser un número entero mayor o igual a cero.'
    );
  }
}

function validarFecha(fecha: Date): Date {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
    throw new ErrorValidacionDominio('La fecha de solicitud del reembolso no es válida.');
  }
  return new Date(fecha.getTime());
}

/** Devolución electrónica asociada a un Pago aprobado (CU-06, CU-07, ADR-006). */
export class Reembolso {
  public readonly id: string;
  public readonly pagoId: string;
  public readonly proveedor: string;
  public readonly referenciaReembolso: string | null;
  public readonly valorCop: number;
  public readonly motivo: MotivoReembolso;
  public readonly estado: EstadoReembolso;
  private readonly _fechaSolicitud: Date;

  private constructor(datos: DatosReembolso) {
    this.id = datos.id;
    this.pagoId = datos.pagoId;
    this.proveedor = datos.proveedor;
    this.referenciaReembolso = datos.referenciaReembolso;
    this.valorCop = datos.valorCop;
    this.motivo = datos.motivo;
    this.estado = datos.estado;
    this._fechaSolicitud = datos.fechaSolicitud;
  }

  public get fechaSolicitud(): Date {
    return new Date(this._fechaSolicitud.getTime());
  }

  public static crear(datos: DatosReembolso): Reembolso {
    return Reembolso.reconstituir(datos);
  }

  public static reconstituir(datos: DatosReembolso): Reembolso {
    const id = validarTextoObligatorio(datos.id, 'id');
    const pagoId = validarTextoObligatorio(datos.pagoId, 'pagoId');
    const proveedor = validarTextoObligatorio(
      datos.proveedor,
      'proveedor',
      LONGITUD_MAX_PROVEEDOR
    ).toLowerCase();
    const referenciaReembolso = validarReferenciaOpcional(datos.referenciaReembolso);
    validarValorCop(datos.valorCop);

    if (!MOTIVOS_REEMBOLSO_VALIDOS.includes(datos.motivo)) {
      throw new ErrorValidacionDominio(`Motivo de reembolso inválido: ${String(datos.motivo)}.`);
    }
    if (!ESTADOS_REEMBOLSO_VALIDOS.includes(datos.estado)) {
      throw new ErrorValidacionDominio(`Estado de reembolso inválido: ${String(datos.estado)}.`);
    }

    const fechaSolicitud = validarFecha(datos.fechaSolicitud);

    return new Reembolso({
      id,
      pagoId,
      proveedor,
      referenciaReembolso,
      valorCop: datos.valorCop,
      motivo: datos.motivo,
      estado: datos.estado,
      fechaSolicitud,
    });
  }

  public estaCompletado(): boolean {
    return this.estado === 'COMPLETADO';
  }
}
