import { ErrorReglaNegocio, ErrorValidacionDominio } from './errores-dominio';

export type EstadoPago = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'REEMBOLSADO';

export type EstadoInicialPago = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export const ESTADOS_PAGO_VALIDOS: readonly EstadoPago[] = [
  'PENDIENTE',
  'APROBADO',
  'RECHAZADO',
  'REEMBOLSADO',
];

const ESTADOS_INICIALES_VALIDOS: readonly EstadoInicialPago[] = [
  'PENDIENTE',
  'APROBADO',
  'RECHAZADO',
];

const LONGITUD_MAX_PROVEEDOR = 60;
const LONGITUD_MAX_REFERENCIA = 150;

export interface DatosNuevoPago {
  id: string;
  reservaId: string;
  proveedor: string;
  referenciaExterna: string;
  valorCop: number;
  estadoInicial?: EstadoInicialPago;
  fechaRegistro: Date;
}

export interface DatosPagoExistente {
  id: string;
  reservaId: string;
  proveedor: string;
  referenciaExterna: string;
  valorCop: number;
  estado: EstadoPago;
  fechaRegistro: Date;
  fechaActualizacion: Date;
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

function validarValorCop(valorCop: number): void {
  if (!Number.isInteger(valorCop) || valorCop < 0) {
    throw new ErrorValidacionDominio(
      'El valor del pago en COP debe ser un número entero mayor o igual a cero.'
    );
  }
}

function validarFecha(fecha: Date, nombreCampo: string): Date {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
    throw new ErrorValidacionDominio(`La fecha ${nombreCampo} no es válida.`);
  }
  return new Date(fecha.getTime());
}

export class Pago {
  public readonly id: string;
  public readonly reservaId: string;
  public readonly proveedor: string;
  public readonly referenciaExterna: string;
  public readonly valorCop: number;
  public readonly fechaRegistro: Date;
  private _estado: EstadoPago;
  private _fechaActualizacion: Date;

  private constructor(datos: DatosPagoExistente) {
    this.id = datos.id;
    this.reservaId = datos.reservaId;
    this.proveedor = datos.proveedor;
    this.referenciaExterna = datos.referenciaExterna;
    this.valorCop = datos.valorCop;
    this._estado = datos.estado;
    this.fechaRegistro = datos.fechaRegistro;
    this._fechaActualizacion = datos.fechaActualizacion;
  }

  public get estado(): EstadoPago {
    return this._estado;
  }

  public get fechaActualizacion(): Date {
    return new Date(this._fechaActualizacion.getTime());
  }

  public static crear(datos: DatosNuevoPago): Pago {
    const estadoInicial = datos.estadoInicial ?? 'PENDIENTE';
    if (!ESTADOS_INICIALES_VALIDOS.includes(estadoInicial)) {
      throw new ErrorValidacionDominio(`Estado inicial de pago inválido: ${String(estadoInicial)}.`);
    }
    const fechaRegistro = validarFecha(datos.fechaRegistro, 'fechaRegistro');

    return Pago.reconstituir({
      id: datos.id,
      reservaId: datos.reservaId,
      proveedor: datos.proveedor,
      referenciaExterna: datos.referenciaExterna,
      valorCop: datos.valorCop,
      estado: estadoInicial,
      fechaRegistro,
      fechaActualizacion: fechaRegistro,
    });
  }

  public static reconstituir(datos: DatosPagoExistente): Pago {
    const id = validarTextoObligatorio(datos.id, 'id');
    const reservaId = validarTextoObligatorio(datos.reservaId, 'reservaId');
    const proveedor = validarTextoObligatorio(
      datos.proveedor,
      'proveedor',
      LONGITUD_MAX_PROVEEDOR
    ).toLowerCase();
    const referenciaExterna = validarTextoObligatorio(
      datos.referenciaExterna,
      'referenciaExterna',
      LONGITUD_MAX_REFERENCIA
    );
    validarValorCop(datos.valorCop);

    if (!ESTADOS_PAGO_VALIDOS.includes(datos.estado)) {
      throw new ErrorValidacionDominio(`Estado de pago inválido: ${String(datos.estado)}.`);
    }

    const fechaRegistro = validarFecha(datos.fechaRegistro, 'fechaRegistro');
    const fechaActualizacion = validarFecha(datos.fechaActualizacion, 'fechaActualizacion');
    if (fechaActualizacion.getTime() < fechaRegistro.getTime()) {
      throw new ErrorValidacionDominio(
        'La fecha de actualización del pago no puede ser anterior a su registro.'
      );
    }

    return new Pago({
      id,
      reservaId,
      proveedor,
      referenciaExterna,
      valorCop: datos.valorCop,
      estado: datos.estado,
      fechaRegistro,
      fechaActualizacion,
    });
  }

  public estaPendiente(): boolean {
    return this._estado === 'PENDIENTE';
  }

  public estaAprobado(): boolean {
    return this._estado === 'APROBADO';
  }

  public estaReembolsado(): boolean {
    return this._estado === 'REEMBOLSADO';
  }

  public bloqueaNuevoIntento(): boolean {
    return this._estado === 'PENDIENTE' || this._estado === 'APROBADO';
  }

  public aprobar(ahora: Date): void {
    const instante = validarFecha(ahora, 'ahora');
    if (this._estado !== 'PENDIENTE') {
      throw new ErrorReglaNegocio(
        `Solo un pago PENDIENTE puede aprobarse (estado actual: ${this._estado}).`
      );
    }
    this._estado = 'APROBADO';
    this._fechaActualizacion = instante;
  }

  public rechazar(ahora: Date): void {
    const instante = validarFecha(ahora, 'ahora');
    if (this._estado !== 'PENDIENTE') {
      throw new ErrorReglaNegocio(
        `Solo un pago PENDIENTE puede rechazarse (estado actual: ${this._estado}).`
      );
    }
    this._estado = 'RECHAZADO';
    this._fechaActualizacion = instante;
  }

  public marcarReembolsado(ahora: Date): void {
    const instante = validarFecha(ahora, 'ahora');
    if (this._estado !== 'APROBADO') {
      throw new ErrorReglaNegocio(
        `Solo un pago APROBADO puede marcarse como reembolsado (estado actual: ${this._estado}).`
      );
    }
    this._estado = 'REEMBOLSADO';
    this._fechaActualizacion = instante;
  }
}
