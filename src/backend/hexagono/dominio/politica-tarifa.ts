import { TipoPublico } from './comprador';
import { ErrorValidacionDominio } from './errores-dominio';

export interface ParametrosCalculoTarifa {
  tipoPublico: TipoPublico;
  precioUnitarioCop: number;
  cantidad: number;
  yaUsoDescuentoEnEvento: boolean;
}

export interface ResultadoCalculoTarifa {
  precioUnitarioCop: number;
  subtotalSinDescuentoCop: number;
  porcentajeDescuento: number;
  descuentoAplicadoCop: number;
  valorTotalCop: number;
  usoDescuentoSia: boolean;
}

const PORCENTAJE_DESCUENTO_POR_TIPO: Record<TipoPublico, number> = {
  ESTUDIANTE: 50,
  EGRESADO: 30,
  PUBLICO_GENERAL: 0,
};

function validarParametros(parametros: ParametrosCalculoTarifa): void {
  if (!Number.isInteger(parametros.precioUnitarioCop) || parametros.precioUnitarioCop < 0) {
    throw new ErrorValidacionDominio(
      'El precio unitario en COP debe ser un número entero mayor o igual a cero.'
    );
  }
  if (!Number.isInteger(parametros.cantidad) || parametros.cantidad < 1) {
    throw new ErrorValidacionDominio('La cantidad de boletas debe ser un número entero mayor o igual a 1.');
  }
}

export class PoliticaTarifa {
  public static determinarTipoPublicoEfectivo(
    esEstudiante: boolean,
    esEgresado: boolean
  ): TipoPublico {
    if (esEstudiante) {
      return 'ESTUDIANTE';
    }
    if (esEgresado) {
      return 'EGRESADO';
    }
    return 'PUBLICO_GENERAL';
  }

  public static obtenerPorcentajeDescuento(tipoPublico: TipoPublico): number {
    return PORCENTAJE_DESCUENTO_POR_TIPO[tipoPublico] ?? 0;
  }

  public static calcular(parametros: ParametrosCalculoTarifa): ResultadoCalculoTarifa {
    validarParametros(parametros);

    const subtotalSinDescuentoCop = parametros.precioUnitarioCop * parametros.cantidad;
    const porcentajeBase = PoliticaTarifa.obtenerPorcentajeDescuento(parametros.tipoPublico);
    const puedeAplicarDescuento = !parametros.yaUsoDescuentoEnEvento && porcentajeBase > 0;

    // El beneficio SIA aplica únicamente a 1 boleta por evento (la del propio comprador).
    const descuentoAplicadoCop = puedeAplicarDescuento
      ? Math.round((parametros.precioUnitarioCop * porcentajeBase) / 100)
      : 0;
    const usoDescuentoSia = descuentoAplicadoCop > 0;

    return {
      precioUnitarioCop: parametros.precioUnitarioCop,
      subtotalSinDescuentoCop,
      porcentajeDescuento: usoDescuentoSia ? porcentajeBase : 0,
      descuentoAplicadoCop,
      valorTotalCop: subtotalSinDescuentoCop - descuentoAplicadoCop,
      usoDescuentoSia,
    };
  }
}
