import { Boleta } from '../dominio/boleta';
import {
  ErrorConflictoDominio,
  ErrorNoEncontrado,
  ErrorReglaNegocio,
  ErrorValidacionDominio,
} from '../dominio/errores-dominio';
import { EstadoInicialPago, Pago } from '../dominio/pago';
import {
  BoletaEmitidaDto,
  PagarReserva,
  ResultadoPago,
  SolicitudConfirmacionPago,
  SolicitudInicioPago,
} from '../puertos/entrada/pagar-reserva';
import { GeneradorQR } from '../puertos/salida/generador-qr';
import { RegistroPasarelasPago } from '../puertos/salida/pasarela-pago';
import { Reloj } from '../puertos/salida/reloj';
import { RepositorioBoletas } from '../puertos/salida/repositorio-boletas';
import { ContextoPagoReserva, RepositorioPagos } from '../puertos/salida/repositorio-pagos';
import { RepositorioReservas } from '../puertos/salida/repositorio-reservas';
import { ServicioMensajeria } from '../puertos/salida/servicio-mensajeria';

export interface DependenciasServicioPagarReserva {
  repositorioPagos: RepositorioPagos;
  repositorioReservas: RepositorioReservas;
  repositorioBoletas: RepositorioBoletas;
  registroPasarelas: RegistroPasarelasPago;
  servicioMensajeria: ServicioMensajeria;
  generadorQR: GeneradorQR;
  reloj: Reloj;
  generarId?: () => string;
}

function validarCampoObligatorio(valor: string, nombreCampo: string): string {
  const limpio = valor.trim();
  if (!limpio) {
    throw new ErrorValidacionDominio(`El campo ${nombreCampo} es obligatorio.`);
  }
  return limpio;
}

function mapearBoletasDto(boletas: readonly Boleta[]): BoletaEmitidaDto[] {
  return boletas.map((boleta) => ({
    boletaId: boleta.id,
    codigoUnico: boleta.codigoUnico,
    imagenQR: boleta.imagenQR,
    fechaEmision: boleta.fechaEmision.toISOString(),
  }));
}

function construirResultadoPago(
  pago: Pago,
  boletas: readonly Boleta[],
  urlCheckout?: string,
  mensaje?: string
): ResultadoPago {
  return {
    pagoId: pago.id,
    reservaId: pago.reservaId,
    proveedor: pago.proveedor,
    referenciaExterna: pago.referenciaExterna,
    valorCop: pago.valorCop,
    estado: pago.estado,
    urlCheckout,
    mensaje,
    boletas: mapearBoletasDto(boletas),
  };
}

export class ServicioPagarReserva implements PagarReserva {
  private readonly repositorioPagos: RepositorioPagos;
  private readonly repositorioReservas: RepositorioReservas;
  private readonly repositorioBoletas: RepositorioBoletas;
  private readonly registroPasarelas: RegistroPasarelasPago;
  private readonly servicioMensajeria: ServicioMensajeria;
  private readonly generadorQR: GeneradorQR;
  private readonly reloj: Reloj;
  private readonly generarId: () => string;

  constructor(dependencias: DependenciasServicioPagarReserva) {
    this.repositorioPagos = dependencias.repositorioPagos;
    this.repositorioReservas = dependencias.repositorioReservas;
    this.repositorioBoletas = dependencias.repositorioBoletas;
    this.registroPasarelas = dependencias.registroPasarelas;
    this.servicioMensajeria = dependencias.servicioMensajeria;
    this.generadorQR = dependencias.generadorQR;
    this.reloj = dependencias.reloj;
    this.generarId = dependencias.generarId ?? (() => globalThis.crypto.randomUUID());
  }

  public async iniciarPago(solicitud: SolicitudInicioPago): Promise<ResultadoPago> {
    const reservaId = validarCampoObligatorio(solicitud.reservaId, 'reservaId');
    const contexto = await this.obtenerContextoObligatorio(reservaId);
    const ahora = this.reloj.ahora();

    await this.validarElegibilidadReserva(contexto, ahora);

    const existeBloqueo = await this.repositorioPagos.existePagoPendienteOAprobado(reservaId);
    if (existeBloqueo) {
      throw new ErrorConflictoDominio(
        'Ya existe un pago pendiente o aprobado en curso para esta reserva.'
      );
    }

    const pasarela = this.registroPasarelas.obtenerActiva();
    const respuesta = await pasarela.iniciarCobro({
      reservaId: contexto.reserva.id,
      valorCop: contexto.reserva.valorTotalCop,
      descripcion: `${contexto.eventoNombre} - ${contexto.localidadNombre} (${contexto.reserva.cantidad} boletas)`,
      compradorDocumento: contexto.reserva.comprador.documento,
      compradorCorreo: contexto.reserva.comprador.correo,
      compradorCelular: contexto.reserva.comprador.celular,
      urlRetorno: solicitud.urlRetorno,
      urlConfirmacion: solicitud.urlConfirmacion,
    });

    const pago = Pago.crear({
      id: this.generarId(),
      reservaId: contexto.reserva.id,
      proveedor: respuesta.proveedor,
      referenciaExterna: respuesta.referenciaExterna,
      valorCop: contexto.reserva.valorTotalCop,
      estadoInicial: respuesta.estado,
      fechaRegistro: ahora,
    });
    await this.repositorioPagos.guardar(pago);

    const boletas = pago.estaAprobado()
      ? await this.confirmarYEmitirBoletas(contexto, ahora)
      : [];

    return construirResultadoPago(pago, boletas, respuesta.urlCheckout, respuesta.mensaje);
  }

  public async confirmarResultado(solicitud: SolicitudConfirmacionPago): Promise<ResultadoPago> {
    validarCampoObligatorio(solicitud.proveedor, 'proveedor');
    const referencia = validarCampoObligatorio(solicitud.referenciaExterna, 'referenciaExterna');
    const pago = await this.repositorioPagos.obtenerPorReferenciaExterna(referencia);
    if (!pago) {
      throw new ErrorNoEncontrado(`No existe un pago con referencia externa ${referencia}.`);
    }

    if (pago.estaAprobado()) {
      const boletas = await this.repositorioBoletas.listarPorReserva(pago.reservaId);
      return construirResultadoPago(pago, boletas);
    }
    if (!pago.estaPendiente()) {
      return construirResultadoPago(pago, []);
    }

    const estadoFinal = await this.resolverEstadoPasarela(pago, solicitud.estadoReportado);
    const ahora = this.reloj.ahora();

    if (estadoFinal === 'PENDIENTE') {
      return construirResultadoPago(pago, []);
    }
    if (estadoFinal === 'RECHAZADO') {
      pago.rechazar(ahora);
      await this.repositorioPagos.actualizar(pago);
      return construirResultadoPago(pago, []);
    }

    const contexto = await this.obtenerContextoObligatorio(pago.reservaId);
    this.validarVigenciaConfirmacionEnPlazo(contexto, ahora);

    pago.aprobar(ahora);
    await this.repositorioPagos.actualizar(pago);
    const boletas = await this.confirmarYEmitirBoletas(contexto, ahora);
    return construirResultadoPago(pago, boletas);
  }

  public async consultarEstadoPago(pagoId: string): Promise<ResultadoPago> {
    const idLimpio = validarCampoObligatorio(pagoId, 'pagoId');
    const pago = await this.repositorioPagos.obtenerPorId(idLimpio);
    if (!pago) {
      throw new ErrorNoEncontrado(`No existe un pago con identificador ${idLimpio}.`);
    }

    const boletas = pago.estaAprobado()
      ? await this.repositorioBoletas.listarPorReserva(pago.reservaId)
      : [];
    return construirResultadoPago(pago, boletas);
  }

  private async obtenerContextoObligatorio(reservaId: string): Promise<ContextoPagoReserva> {
    const contexto = await this.repositorioPagos.obtenerContextoReserva(reservaId);
    if (!contexto) {
      throw new ErrorNoEncontrado(`No existe la reserva ${reservaId}.`);
    }
    return contexto;
  }

  private async validarElegibilidadReserva(
    contexto: ContextoPagoReserva,
    ahora: Date
  ): Promise<void> {
    if (contexto.eventoEstado !== 'PUBLICADO') {
      throw new ErrorReglaNegocio('Solo se pueden pagar reservas de eventos en estado PUBLICADO.');
    }
    if (ahora.getTime() >= contexto.eventoFechaHoraInicio.getTime()) {
      throw new ErrorReglaNegocio(
        'La venta de boletas está cerrada porque el evento ya alcanzó su hora de inicio.'
      );
    }
    if (contexto.reserva.estado === 'CONFIRMADA') {
      throw new ErrorConflictoDominio('La reserva ya fue pagada y confirmada.');
    }
    if (contexto.reserva.haVencido(ahora)) {
      if (contexto.reserva.estado === 'VIGENTE') {
        contexto.reserva.marcarVencida();
        await this.repositorioReservas.guardar(contexto.reserva);
      }
      throw new ErrorReglaNegocio('La reserva venció y no puede ser pagada.');
    }
    if (!contexto.reserva.estaVigente(ahora)) {
      throw new ErrorReglaNegocio(
        `No es posible pagar una reserva en estado ${contexto.reserva.estado}.`
      );
    }
  }

  private validarVigenciaConfirmacionEnPlazo(contexto: ContextoPagoReserva, ahora: Date): void {
    if (
      ahora.getTime() >= contexto.eventoFechaHoraInicio.getTime() ||
      !contexto.reserva.estaVigente(ahora)
    ) {
      throw new ErrorReglaNegocio(
        'La confirmación llegó fuera de vigencia o tras el inicio del evento; requiere flujo de confirmación tardía.'
      );
    }
  }

  private async resolverEstadoPasarela(
    pago: Pago,
    estadoReportado?: EstadoInicialPago
  ): Promise<EstadoInicialPago> {
    if (estadoReportado) {
      return estadoReportado;
    }
    const pasarela = this.registroPasarelas.obtenerPorProveedor(pago.proveedor);
    const respuesta = await pasarela.consultarEstado(pago.referenciaExterna);
    return respuesta.estado;
  }

  private async confirmarYEmitirBoletas(
    contexto: ContextoPagoReserva,
    ahora: Date
  ): Promise<Boleta[]> {
    contexto.reserva.confirmar();
    await this.repositorioReservas.guardar(contexto.reserva);

    const boletas = await this.generarBoletas(contexto, ahora);
    await this.repositorioBoletas.guardarLote(boletas);
    await this.notificarBoletasSinAbortarCompra(contexto, boletas);
    return boletas;
  }

  private async generarBoletas(contexto: ContextoPagoReserva, ahora: Date): Promise<Boleta[]> {
    const boletas: Boleta[] = [];
    for (let i = 0; i < contexto.reserva.cantidad; i += 1) {
      const codigoUnico = this.generadorQR.generarCodigoUnico();
      const imagenQR = await this.generadorQR.generarImagenQR(codigoUnico);
      boletas.push(
        Boleta.crear({
          id: this.generarId(),
          reservaId: contexto.reserva.id,
          eventoId: contexto.reserva.eventoId,
          localidadId: contexto.reserva.localidadId,
          compradorDocumento: contexto.reserva.comprador.documento,
          codigoUnico,
          imagenQR,
          fechaEmision: ahora,
        })
      );
    }
    return boletas;
  }

  private async notificarBoletasSinAbortarCompra(
    contexto: ContextoPagoReserva,
    boletas: readonly Boleta[]
  ): Promise<void> {
    try {
      await this.servicioMensajeria.enviarBoletas({
        compradorCorreo: contexto.reserva.comprador.correo,
        compradorDocumento: contexto.reserva.comprador.documento,
        eventoNombre: contexto.eventoNombre,
        eventoFechaHoraInicio: contexto.eventoFechaHoraInicio.toISOString(),
        localidadNombre: contexto.localidadNombre,
        valorTotalCop: contexto.reserva.valorTotalCop,
        boletas: boletas.map((boleta) => ({
          codigoUnico: boleta.codigoUnico,
          imagenQR: boleta.imagenQR,
          fechaEmision: boleta.fechaEmision.toISOString(),
        })),
      });
    } catch (error) {
      // ADR-007 / DT-01: un fallo del proveedor de correo no revierte boletas ya emitidas.
      console.error(
        `[pagos] Boletas emitidas para reserva ${contexto.reserva.id}, pero falló el envío por mensajería:`,
        error
      );
    }
  }
}
