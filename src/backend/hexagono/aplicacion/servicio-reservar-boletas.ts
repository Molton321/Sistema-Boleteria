import { Comprador } from '../dominio/comprador';
import {
  ErrorConflictoDominio,
  ErrorReglaNegocio,
  ErrorValidacionDominio,
} from '../dominio/errores-dominio';
import { PoliticaTarifa } from '../dominio/politica-tarifa';
import {
  MAXIMO_BOLETAS_POR_EVENTO,
  Reserva,
  validarCantidadBoletas,
} from '../dominio/reserva';
import {
  ReservarBoletas,
  ResultadoReserva,
  SolicitudReserva,
} from '../puertos/entrada/reservar-boletas';
import { ConsultaSIA } from '../puertos/salida/consulta-sia';
import { Reloj } from '../puertos/salida/reloj';
import {
  ContextoLocalidadBloqueada,
  RepositorioReservas,
} from '../puertos/salida/repositorio-reservas';

export interface DependenciasServicioReservarBoletas {
  repositorioReservas: RepositorioReservas;
  consultaSIA: ConsultaSIA;
  reloj: Reloj;
  generarId?: () => string;
}

function validarIdentificadorRequerido(valor: string, nombreCampo: string): string {
  const limpio = valor.trim();
  if (!limpio) {
    throw new ErrorValidacionDominio(`El campo ${nombreCampo} es obligatorio.`);
  }
  return limpio;
}

function validarDisponibilidadEvento(contexto: ContextoLocalidadBloqueada, ahora: Date): void {
  if (contexto.eventoEstado !== 'PUBLICADO') {
    throw new ErrorReglaNegocio(
      'Solo es posible reservar boletas para eventos en estado PUBLICADO.'
    );
  }
  if (ahora.getTime() >= contexto.eventoFechaHoraInicio.getTime()) {
    throw new ErrorReglaNegocio(
      'La venta de boletas está cerrada porque el evento ya alcanzó su hora de inicio.'
    );
  }
}

function validarCupoYTopeComprador(
  contexto: ContextoLocalidadBloqueada,
  cantidadSolicitada: number
): number {
  const cupoDisponible =
    contexto.localidadAforo -
    contexto.boletasPagadasLocalidad -
    contexto.boletasReservadasVigentesLocalidad;

  if (cupoDisponible < cantidadSolicitada) {
    throw new ErrorConflictoDominio(
      'No hay cupo disponible suficiente en la localidad seleccionada.'
    );
  }

  if (contexto.boletasCompradorEnEvento + cantidadSolicitada > MAXIMO_BOLETAS_POR_EVENTO) {
    throw new ErrorConflictoDominio(
      `Se supera el máximo de ${MAXIMO_BOLETAS_POR_EVENTO} boletas por evento para este comprador.`
    );
  }

  return cupoDisponible - cantidadSolicitada;
}

function construirResultado(
  reserva: Reserva,
  precioUnitarioCop: number,
  cupoDisponibleRestante: number
): ResultadoReserva {
  return {
    reservaId: reserva.id,
    eventoId: reserva.eventoId,
    localidadId: reserva.localidadId,
    estado: reserva.estado,
    cantidad: reserva.cantidad,
    tipoPublico: reserva.comprador.tipoPublico,
    precioUnitarioCop,
    descuentoAplicadoCop: reserva.descuentoAplicadoCop,
    usoDescuentoSia: reserva.usoDescuentoSia,
    valorTotalCop: reserva.valorTotalCop,
    fechaCreacion: reserva.fechaCreacion.toISOString(),
    fechaVencimiento: reserva.fechaVencimiento.toISOString(),
    cupoDisponibleRestante,
  };
}

export class ServicioReservarBoletas implements ReservarBoletas {
  private readonly repositorioReservas: RepositorioReservas;
  private readonly consultaSIA: ConsultaSIA;
  private readonly reloj: Reloj;
  private readonly generarId: () => string;

  constructor(dependencias: DependenciasServicioReservarBoletas) {
    this.repositorioReservas = dependencias.repositorioReservas;
    this.consultaSIA = dependencias.consultaSIA;
    this.reloj = dependencias.reloj;
    this.generarId = dependencias.generarId ?? (() => globalThis.crypto.randomUUID());
  }

  public async ejecutar(solicitud: SolicitudReserva): Promise<ResultadoReserva> {
    const eventoId = validarIdentificadorRequerido(solicitud.eventoId, 'eventoId');
    const localidadId = validarIdentificadorRequerido(solicitud.localidadId, 'localidadId');
    validarCantidadBoletas(solicitud.cantidad);

    const compradorBase = Comprador.crear({
      documento: solicitud.documento,
      correo: solicitud.correo,
      celular: solicitud.celular,
      tipoPublico: 'PUBLICO_GENERAL',
    });

    const ahora = this.reloj.ahora();
    // ADR-005 / EAC-04: consulta SIA fuera del bloqueo SQL para mantener transacciones cortas.
    const tipoPublico = await this.consultaSIA.consultarPorDocumento(compradorBase.documento);
    const comprador = Comprador.crear({
      documento: compradorBase.documento,
      correo: compradorBase.correo,
      celular: compradorBase.celular,
      tipoPublico,
    });

    return this.repositorioReservas.ejecutarConBloqueoDeLocalidad(
      eventoId,
      localidadId,
      comprador.documento,
      ahora,
      async (contexto, guardarReserva) => {
        validarDisponibilidadEvento(contexto, ahora);
        const cupoDisponibleRestante = validarCupoYTopeComprador(contexto, solicitud.cantidad);

        const tarifa = PoliticaTarifa.calcular({
          tipoPublico: comprador.tipoPublico,
          precioUnitarioCop: contexto.localidadPrecioCop,
          cantidad: solicitud.cantidad,
          yaUsoDescuentoEnEvento: contexto.yaUsoDescuentoEnEvento,
        });

        const reserva = Reserva.crear({
          id: this.generarId(),
          eventoId: contexto.eventoId,
          localidadId: contexto.localidadId,
          comprador,
          cantidad: solicitud.cantidad,
          valorTotalCop: tarifa.valorTotalCop,
          descuentoAplicadoCop: tarifa.descuentoAplicadoCop,
          usoDescuentoSia: tarifa.usoDescuentoSia,
          fechaCreacion: ahora,
        });

        await guardarReserva(reserva);
        return construirResultado(reserva, tarifa.precioUnitarioCop, cupoDisponibleRestante);
      }
    );
  }
}
