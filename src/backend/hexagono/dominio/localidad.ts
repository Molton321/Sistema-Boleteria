import { ErrorValidacionDominio } from './errores-dominio';

export interface DatosLocalidad {
  readonly id: string;
  readonly nombre: string;
  readonly aforo: number;
  readonly precioCop: number;
}

/** Zona de un Evento con aforo y precio propios en pesos colombianos (RN-a). */
export class Localidad {
  public readonly id: string;
  public readonly nombre: string;
  public readonly aforo: number;
  public readonly precioCop: number;

  constructor(datos: DatosLocalidad) {
    const nombre = datos.nombre.trim();
    if (!datos.id.trim()) {
      throw new ErrorValidacionDominio('La localidad requiere identificador.');
    }
    if (!nombre) {
      throw new ErrorValidacionDominio('La localidad requiere nombre.');
    }
    if (!Number.isInteger(datos.aforo) || datos.aforo <= 0) {
      throw new ErrorValidacionDominio(
        `El aforo de la localidad "${nombre}" debe ser un entero mayor que cero.`
      );
    }
    if (!Number.isInteger(datos.precioCop) || datos.precioCop < 0) {
      throw new ErrorValidacionDominio(
        `El precio de la localidad "${nombre}" debe ser un entero en COP mayor o igual a cero.`
      );
    }
    this.id = datos.id;
    this.nombre = nombre;
    this.aforo = datos.aforo;
    this.precioCop = datos.precioCop;
  }
}
