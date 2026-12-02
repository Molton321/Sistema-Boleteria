import { RelojControlable } from '../adaptadores/salida/reloj/reloj-controlable';
import { RelojSistema } from '../adaptadores/salida/reloj/reloj-sistema';
import { Reloj } from '../hexagono/puertos/salida/reloj';
import { ModoReloj } from './env';

export interface ResultadoFabricaReloj {
  readonly reloj: Reloj;
  readonly relojControlable: RelojControlable | null;
}

export function crearReloj(modo: ModoReloj): ResultadoFabricaReloj {
  if (modo === 'controllable') {
    const relojControlable = new RelojControlable();
    return { reloj: relojControlable, relojControlable };
  }
  return { reloj: new RelojSistema(), relojControlable: null };
}
