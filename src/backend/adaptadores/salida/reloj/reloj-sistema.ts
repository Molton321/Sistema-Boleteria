import { Reloj } from '../../../hexagono/puertos/salida/reloj';

export class RelojSistema implements Reloj {
  ahora(): Date {
    return new Date();
  }
}
