import { ErrorValidacionDominio } from '../../../hexagono/dominio/errores/error-dominio';
import { Reloj } from '../../../hexagono/puertos/salida/reloj';

export class RelojControlable implements Reloj {
  private fechaFija: Date | null = null;
  private desplazamientoMs = 0;

  constructor(fechaInicial?: Date) {
    if (fechaInicial) {
      this.fijarFecha(fechaInicial);
    }
  }

  ahora(): Date {
    if (this.fechaFija) {
      return new Date(this.fechaFija.getTime());
    }
    return new Date(Date.now() + this.desplazamientoMs);
  }

  adelantarMinutos(minutos: number): Date {
    if (!Number.isFinite(minutos) || minutos <= 0) {
      throw new ErrorValidacionDominio('Los minutos a adelantar deben ser un número positivo.');
    }
    const deltaMs = minutos * 60 * 1000;
    if (this.fechaFija) {
      this.fechaFija = new Date(this.fechaFija.getTime() + deltaMs);
    } else {
      this.desplazamientoMs += deltaMs;
    }
    return this.ahora();
  }

  fijarFecha(fecha: Date): Date {
    if (Number.isNaN(fecha.getTime())) {
      throw new ErrorValidacionDominio('La fecha proporcionada para el reloj no es válida.');
    }
    this.fechaFija = new Date(fecha.getTime());
    this.desplazamientoMs = 0;
    return this.ahora();
  }

  reiniciar(): Date {
    this.fechaFija = null;
    this.desplazamientoMs = 0;
    return this.ahora();
  }
}
