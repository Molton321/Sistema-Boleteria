import { Comprador } from './comprador';
import { ErrorReglaNegocio, ErrorValidacionDominio } from './errores-dominio';

export type EstadoReserva = 'VIGENTE' | 'CONFIRMADA' | 'VENCIDA' | 'ANULADA';

export const ESTADOS_RESERVA_VALIDOS: readonly EstadoReserva[] = [
  'VIGENTE',
  'CONFIRMADA',
  'VENCIDA',
  'ANULADA',
];

export const MINIMO_BOLETAS_POR_RESERVA = 1;
export const MAXIMO_BOLETAS_POR_RESERVA = 4;
export const MAXIMO_BOLETAS_POR_EVENTO = 4;
export const DURACION_RESERVA_MINUTOS = 10;
export const DURACION_RESERVA_MS = DURACION_RESERVA_MINUTOS * 60 * 1000;

export interface DatosNuevaReserva {
  id: string;
  eventoId: string;
  localidadId: string;
  comprador: Comprador;
  cantidad: number;
  valorTotalCop: number;
  descuentoAplicadoCop: number;
  usoDescuentoSia: boolean;
  fechaCreacion: Date;
}

export interface DatosReservaExistente extends DatosNuevaReserva {
  estado: EstadoReserva;
  fechaVencimiento: Date;
}

export function validarCantidadBoletas(cantidad: number): void {
  if (
    !Number.isInteger(cantidad) ||
    cantidad < MINIMO_BOLETAS_POR_RESERVA ||
    cantidad > MAXIMO_BOLETAS_POR_RESERVA
  ) {
    throw new ErrorValidacionDominio(
      `Una reserva debe tener entre ${MINIMO_BOLETAS_POR_RESERVA} y ${MAXIMO_BOLETAS_POR_RESERVA} boletas.`
    );
  }
}

function validarIdentificador(valor: string, nombreCampo: string): string {
  const limpio = valor.trim();
  if (!limpio) {
    throw new ErrorValidacionDominio(`El campo ${nombreCampo} es obligatorio.`);
  }
  return limpio;
}

function validarMontoCop(valor: number, nombreCampo: string): void {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new ErrorValidacionDominio(
      `El campo ${nombreCampo} debe ser un entero en COP mayor o igual a cero.`
    );
  }
}

function validarFecha(fecha: Date, nombreCampo: string): Date {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
    throw new ErrorValidacionDominio(`La fecha ${nombreCampo} no es válida.`);
  }
  return new Date(fecha.getTime());
}

export class Reserva {
  public readonly id: string;
  public readonly eventoId: string;
  public readonly localidadId: string;
  public readonly comprador: Comprador;
  public readonly cantidad: number;
  public readonly valorTotalCop: number;
  public readonly descuentoAplicadoCop: number;
  public readonly usoDescuentoSia: boolean;
  public readonly fechaCreacion: Date;
  public readonly fechaVencimiento: Date;
  private _estado: EstadoReserva;

  private constructor(datos: DatosReservaExistente) {
    this.id = datos.id;
    this.eventoId = datos.eventoId;
    this.localidadId = datos.localidadId;
    this.comprador = datos.comprador;
    this.cantidad = datos.cantidad;
    this._estado = datos.estado;
    this.valorTotalCop = datos.valorTotalCop;
    this.descuentoAplicadoCop = datos.descuentoAplicadoCop;
    this.usoDescuentoSia = datos.usoDescuentoSia;
    this.fechaCreacion = datos.fechaCreacion;
    this.fechaVencimiento = datos.fechaVencimiento;
  }

  public get estado(): EstadoReserva {
    return this._estado;
  }

  public static crear(datos: DatosNuevaReserva): Reserva {
    const fechaCreacion = validarFecha(datos.fechaCreacion, 'fechaCreacion');
    const fechaVencimiento = new Date(fechaCreacion.getTime() + DURACION_RESERVA_MS);

    return Reserva.reconstituir({
      ...datos,
      estado: 'VIGENTE',
      fechaCreacion,
      fechaVencimiento,
    });
  }

  public static reconstituir(datos: DatosReservaExistente): Reserva {
    const id = validarIdentificador(datos.id, 'id');
    const eventoId = validarIdentificador(datos.eventoId, 'eventoId');
    const localidadId = validarIdentificador(datos.localidadId, 'localidadId');
    validarCantidadBoletas(datos.cantidad);
    validarMontoCop(datos.valorTotalCop, 'valorTotalCop');
    validarMontoCop(datos.descuentoAplicadoCop, 'descuentoAplicadoCop');

    if (!ESTADOS_RESERVA_VALIDOS.includes(datos.estado)) {
      throw new ErrorValidacionDominio(`Estado de reserva inválido: ${String(datos.estado)}.`);
    }

    const fechaCreacion = validarFecha(datos.fechaCreacion, 'fechaCreacion');
    const fechaVencimiento = validarFecha(datos.fechaVencimiento, 'fechaVencimiento');
    if (fechaVencimiento.getTime() < fechaCreacion.getTime()) {
      throw new ErrorValidacionDominio(
        'La fecha de vencimiento de la reserva no puede ser anterior a su creación.'
      );
    }

    return new Reserva({
      ...datos,
      id,
      eventoId,
      localidadId,
      fechaCreacion,
      fechaVencimiento,
    });
  }

  public estaVigente(ahora: Date): boolean {
    const instante = validarFecha(ahora, 'ahora');
    return this._estado === 'VIGENTE' && instante.getTime() < this.fechaVencimiento.getTime();
  }

  public haVencido(ahora: Date): boolean {
    const instante = validarFecha(ahora, 'ahora');
    return (
      this._estado === 'VENCIDA' ||
      (this._estado === 'VIGENTE' && instante.getTime() >= this.fechaVencimiento.getTime())
    );
  }

  public confirmar(): void {
    if (this._estado !== 'VIGENTE' && this._estado !== 'VENCIDA') {
      throw new ErrorReglaNegocio(
        `No es posible confirmar una reserva en estado ${this._estado}.`
      );
    }
    this._estado = 'CONFIRMADA';
  }

  public marcarVencida(): void {
    if (this._estado !== 'VIGENTE') {
      throw new ErrorReglaNegocio(
        `Solo una reserva VIGENTE puede marcarse como vencida (actual: ${this._estado}).`
      );
    }
    this._estado = 'VENCIDA';
  }

  public anular(): void {
    if (this._estado !== 'VIGENTE') {
      throw new ErrorReglaNegocio(
        `Solo una reserva VIGENTE puede anularse (actual: ${this._estado}).`
      );
    }
    this._estado = 'ANULADA';
  }
}
