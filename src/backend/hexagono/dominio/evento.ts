import {
  ErrorConflictoDominio,
  ErrorReglaNegocio,
  ErrorValidacionDominio,
} from './errores-dominio';
import { Localidad } from './localidad';

export type EstadoEvento = 'BORRADOR' | 'PUBLICADO' | 'CANCELADO';

export interface DatosEditablesEvento {
  readonly nombre: string;
  readonly fechaHoraInicio: Date;
  readonly lugar: string;
  readonly localidades: readonly Localidad[];
}

export interface DatosEvento extends DatosEditablesEvento {
  readonly id: string;
  readonly organizadorId: string;
  readonly estado: EstadoEvento;
}

function validarDatosEditables(datos: DatosEditablesEvento): void {
  if (!datos.nombre.trim()) {
    throw new ErrorValidacionDominio('El evento requiere nombre.');
  }
  if (!datos.lugar.trim()) {
    throw new ErrorValidacionDominio('El evento requiere lugar.');
  }
  if (!(datos.fechaHoraInicio instanceof Date) || Number.isNaN(datos.fechaHoraInicio.getTime())) {
    throw new ErrorValidacionDominio('La fecha y hora de inicio del evento no son válidas.');
  }
  if (datos.localidades.length === 0) {
    throw new ErrorValidacionDominio('El evento debe tener al menos una localidad.');
  }
  const nombres = datos.localidades.map((localidad) => localidad.nombre.toLowerCase());
  if (new Set(nombres).size !== nombres.length) {
    throw new ErrorValidacionDominio('El evento no puede tener dos localidades con el mismo nombre.');
  }
}

/** Evento cultural con sus localidades (RN-a). Solo se edita mientras está en BORRADOR. */
export class Evento {
  public readonly id: string;
  public readonly organizadorId: string;
  private _nombre: string;
  private _fechaHoraInicio: Date;
  private _lugar: string;
  private _estado: EstadoEvento;
  private _localidades: readonly Localidad[];

  private constructor(datos: DatosEvento) {
    if (!datos.id.trim() || !datos.organizadorId.trim()) {
      throw new ErrorValidacionDominio('El evento requiere identificador y organizador.');
    }
    validarDatosEditables(datos);
    this.id = datos.id;
    this.organizadorId = datos.organizadorId;
    this._nombre = datos.nombre.trim();
    this._fechaHoraInicio = datos.fechaHoraInicio;
    this._lugar = datos.lugar.trim();
    this._estado = datos.estado;
    this._localidades = [...datos.localidades];
  }

  static crearBorrador(
    id: string,
    organizadorId: string,
    datos: DatosEditablesEvento
  ): Evento {
    return new Evento({ ...datos, id, organizadorId, estado: 'BORRADOR' });
  }

  static reconstituir(datos: DatosEvento): Evento {
    return new Evento(datos);
  }

  get nombre(): string {
    return this._nombre;
  }

  get fechaHoraInicio(): Date {
    return this._fechaHoraInicio;
  }

  get lugar(): string {
    return this._lugar;
  }

  get estado(): EstadoEvento {
    return this._estado;
  }

  get localidades(): readonly Localidad[] {
    return this._localidades;
  }

  /** CU-02: pasa a PUBLICADO solo desde BORRADOR y antes de la hora de inicio según el Reloj. */
  publicar(ahora: Date): void {
    if (this._estado !== 'BORRADOR') {
      throw new ErrorReglaNegocio('Solo un evento en borrador puede publicarse.');
    }
    if (this._fechaHoraInicio.getTime() <= ahora.getTime()) {
      throw new ErrorReglaNegocio('La hora de inicio del evento ya pasó; no se puede publicar.');
    }
    this._estado = 'PUBLICADO';
  }

  /** CU-07: pasa a CANCELADO solo desde PUBLICADO y antes de la hora de inicio según el Reloj. */
  cancelar(ahora: Date): void {
    if (this._estado !== 'PUBLICADO') {
      throw new ErrorConflictoDominio('Solo se pueden cancelar eventos en estado PUBLICADO.');
    }
    if (this._fechaHoraInicio.getTime() <= ahora.getTime()) {
      throw new ErrorReglaNegocio('No se puede cancelar un evento que ya inició.');
    }
    this._estado = 'CANCELADO';
  }

  actualizarBorrador(datos: DatosEditablesEvento): void {
    if (this._estado === 'PUBLICADO') {
      throw new ErrorReglaNegocio(
        'Las localidades de un evento publicado no se pueden modificar.'
      );
    }
    if (this._estado !== 'BORRADOR') {
      throw new ErrorReglaNegocio('Solo un evento en borrador se puede modificar.');
    }
    validarDatosEditables(datos);
    this._nombre = datos.nombre.trim();
    this._fechaHoraInicio = datos.fechaHoraInicio;
    this._lugar = datos.lugar.trim();
    this._localidades = [...datos.localidades];
  }
}
