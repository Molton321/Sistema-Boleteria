import { ErrorValidacionDominio } from './errores-dominio';

export interface DatosOrganizador {
  readonly id: string;
  readonly nombre: string;
  readonly correo: string;
  readonly hashContrasena: string;
}

export class Organizador {
  public readonly id: string;
  public readonly nombre: string;
  public readonly correo: string;
  public readonly hashContrasena: string;

  constructor(datos: DatosOrganizador) {
    if (!datos.id.trim()) {
      throw new ErrorValidacionDominio('El organizador requiere identificador.');
    }
    if (!datos.nombre.trim()) {
      throw new ErrorValidacionDominio('El organizador requiere nombre.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)) {
      throw new ErrorValidacionDominio('El correo del organizador no es válido.');
    }
    if (!datos.hashContrasena) {
      throw new ErrorValidacionDominio('El organizador requiere contraseña.');
    }
    this.id = datos.id;
    this.nombre = datos.nombre.trim();
    this.correo = datos.correo.trim().toLowerCase();
    this.hashContrasena = datos.hashContrasena;
  }
}