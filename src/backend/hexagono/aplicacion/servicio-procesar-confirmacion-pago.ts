import { Boleta } from '../dominio/boleta';
import { ErrorNoEncontrado, ErrorValidacionDominio } from '../dominio/errores-dominio';
import { EstadoInicialPago, Pago } from '../dominio/pago';
import { Reembolso } from '../dominio/reembolso';
import { BoletaEmitidaDto } from '../puertos/entrada/pagar-reserva';
import {
  ProcesarConfirmacionPago,
  ReembolsoRegistradoDto,
  ResultadoConfirmacionPago,
  SolicitudConfirmacionWebhook,
} from '../puertos/entrada/procesar-confirmacion-pago';
import { GeneradorQR } from '../puertos/salida/generador-qr';
import { RegistroPasarelasPago } from '../puertos/salida/pasarela-pago';
import { Reloj } from '../puertos/salida/reloj';
import { RepositorioBoletas } from '../puertos/salida/repositorio-boletas';
import {
  ContextoPagoReserva,
  RepositorioPagosConReembolso,
} from '../puertos/salida/repositorio-pagos';
import { RepositorioReservas } from '../puertos/salida/repositorio-reservas';
import { ServicioMensajeria } from '../puertos/salida/servicio-mensajeria';

export interface DependenciasServicioConfirmacionPago {
  repositorioPagos: RepositorioPagosConReembolso;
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

function mapearReembolsoDto(reembolso: Reembolso): ReembolsoRegistradoDto {
  return {
    reembolsoId: reembolso.id,
    proveedor: reembolso.proveedor,
    referenciaReembolso: reembolso.referenciaReembolso,
    valorCop: reembolso.valorCop,
    motivo: reembolso.motivo,
    estado: reembolso.estado,
    fechaSolicitud: reembolso.fechaSolicitud.toISOString(),
  };
}

function construirResultado(
  pago: Pago,
  opciones: {
    confirmacionTardia: boolean;
    boletas?: readonly Boleta[];
    reembolso?: Reembolso | null;
    mensaje?: string;
  }
): ResultadoConfirmacionPago {
  return {
    pagoId: pago.id,
    reservaId: pago.reservaId,
    proveedor: pago.proveedor,
    referenciaExterna: pago.referenciaExterna,
    valorCop: pago.valorCop,
    estado: pago.estado,
    confirmacionTardia: opciones.confirmacionTardia,
    mensaje: opciones.mensaje,
    boletas: mapearBoletasDto(opciones.boletas ?? []),
    reembolso: opciones.reembolso ? mapearReembolsoDto(opciones.reembolso) : undefined,
  };
}

export class ServicioProcesarConfirmacionPago implements ProcesarConfirmacionPago {
  private readonly repositorioPagos: RepositorioPagosConReembolso;
  private readonly repositorioReservas: RepositorioReservas;
  private readonly repositorioBoletas: RepositorioBoletas;
  private readonly registroPasarelas: RegistroPasarelasPago;
  private readonly servicioMensajeria: ServicioMensajeria;
  private readonly generadorQR: GeneradorQR;
  private readonly reloj: Reloj;
  private readonly generarId: () => string;

  constructor(dependencias: DependenciasServicioConfirmacionPago) {
    this.repositorioPagos = dependencias.repositorioPagos;
    this.repositorioReservas = dependencias.repositorioReservas;
    this.repositorioBoletas = dependencias.repositorioBoletas;
    this.registroPasarelas = dependencias.registroPasarelas;
    this.servicioMensajeria = dependencias.servicioMensajeria;
    this.generadorQR = dependencias.generadorQR;
    this.reloj = dependencias.reloj;
    this.generarId = dependencias.generarId ?? (() => globalThis.crypto.randomUUID());
  }

  public async procesar(
    solicitud: SolicitudConfirmacionWebhook
  ): Promise<ResultadoConfirmacionPago> {
    validarCampoObligatorio(solicitud.proveedor, 'proveedor');
    const referencia = validarCampoObligatorio(solicitud.referenciaExterna, 'referenciaExterna');
    const pago = await this.repositorioPagos.obtenerPorReferenciaExterna(referencia);
    if (!pago) {
      throw new ErrorNoEncontrado(`No existe un pago con referencia externa ${referencia}.`);
    }

    const resultadoPrevio = await this.resolverIdempotencia(pago);
    if (resultadoPrevio) {
      return resultadoPrevio;
    }

    const estadoFinal = await this.resolverEstadoPasarela(pago, solicitud.estadoReportado);
    const ahora = this.reloj.ahora();

    if (estadoFinal === 'PENDIENTE') {
      return construirResultado(pago, {
        confirmacionTardia: false,
        mensaje: 'El pago continúa pendiente de confirmación.',
      });
    }

    const contexto = await this.obtenerContextoObligatorio(pago.reservaId);
    if (estadoFinal === 'RECHAZADO') {
      return this.procesarRechazo(pago, contexto, ahora);
    }

    return this.procesarAprobacion(pago, contexto, ahora);
  }

  private async resolverIdempotencia(pago: Pago): Promise<ResultadoConfirmacionPago | null> {
    if (pago.estaAprobado()) {
      const boletas = await this.repositorioBoletas.listarPorReserva(pago.reservaId);
      return construirResultado(pago, {
        confirmacionTardia: false,
        boletas,
        mensaje: 'Confirmación ya procesada previamente (pago APROBADO).',
      });
    }
    if (pago.estaReembolsado()) {
      const reembolso = await this.repositorioPagos.obtenerReembolsoPorPago(pago.id);
      return construirResultado(pago, {
        confirmacionTardia: true,
        reembolso,
        mensaje: 'Confirmación ya procesada previamente (pago REEMBOLSADO).',
      });
    }
    if (!pago.estaPendiente()) {
      return construirResultado(pago, {
        confirmacionTardia: false,
        mensaje: `Pago ya finalizado en estado ${pago.estado}.`,
      });
    }
    return null;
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

  private async obtenerContextoObligatorio(reservaId: string): Promise<ContextoPagoReserva> {
    const contexto = await this.repositorioPagos.obtenerContextoReserva(reservaId);
    if (!contexto) {
      throw new ErrorNoEncontrado(`No existe la reserva ${reservaId}.`);
    }
    return contexto;
  }

  private async procesarRechazo(
    pago: Pago,
    contexto: ContextoPagoReserva,
    ahora: Date
  ): Promise<ResultadoConfirmacionPago> {
    pago.rechazar(ahora);
    await this.repositorioPagos.actualizar(pago);

    if (contexto.reserva.haVencido(ahora) && contexto.reserva.estado === 'VIGENTE') {
      contexto.reserva.marcarVencida();
      await this.repositorioReservas.guardar(contexto.reserva);
    }

    return construirResultado(pago, {
      confirmacionTardia: contexto.reserva.haVencido(ahora),
      mensaje: 'Pago rechazado por la pasarela; no se emitieron boletas ni reembolso.',
    });
  }

  private async procesarAprobacion(
    pago: Pago,
    contexto: ContextoPagoReserva,
    ahora: Date
  ): Promise<ResultadoConfirmacionPago> {
    if (contexto.eventoEstado !== 'PUBLICADO') {
      return this.ejecutarReembolsoAutomatico(
        pago,
        contexto,
        ahora,
        `El evento se encuentra en estado ${contexto.eventoEstado}; reembolso automático tramitado.`
      );
    }

    if (ahora.getTime() >= contexto.eventoFechaHoraInicio.getTime()) {
      return this.ejecutarReembolsoAutomatico(
        pago,
        contexto,
        ahora,
        'Confirmación recibida desde o después de la hora de inicio del evento; reembolso automático tramitado.'
      );
    }

    if (contexto.reserva.estaVigente(ahora)) {
      const boletas = await this.confirmarPagoYEmitirBoletas(pago, contexto, ahora);
      await this.notificarBoletasSinAbortar(contexto, boletas);
      return construirResultado(pago, {
        confirmacionTardia: false,
        boletas,
        mensaje: 'Confirmación procesada dentro del plazo y boletas emitidas.',
      });
    }

    return this.procesarConfirmacionTardiaConCupo(pago, contexto, ahora);
  }

  private async procesarConfirmacionTardiaConCupo(
    pago: Pago,
    contexto: ContextoPagoReserva,
    ahora: Date
  ): Promise<ResultadoConfirmacionPago> {
    const boletasEmitidas = await this.repositorioPagos.ejecutarConBloqueoCupoConfirmacionTardia(
      contexto.reserva.localidadId,
      ahora,
      async (cupo) => {
        if (cupo.cupoDisponible < contexto.reserva.cantidad) {
          return null;
        }
        return this.confirmarPagoYEmitirBoletas(pago, contexto, ahora);
      }
    );

    if (boletasEmitidas) {
      await this.notificarBoletasSinAbortar(contexto, boletasEmitidas);
      return construirResultado(pago, {
        confirmacionTardia: true,
        boletas: boletasEmitidas,
        mensaje:
          'Confirmación tardía aceptada: aún había cupo disponible antes del inicio del evento y se emitieron las boletas.',
      });
    }

    return this.ejecutarReembolsoAutomatico(
      pago,
      contexto,
      ahora,
      'Confirmación tardía sin cupo disponible en la localidad; reembolso automático tramitado.'
    );
  }

  private async confirmarPagoYEmitirBoletas(
    pago: Pago,
    contexto: ContextoPagoReserva,
    ahora: Date
  ): Promise<Boleta[]> {
    pago.aprobar(ahora);
    await this.repositorioPagos.actualizar(pago);

    contexto.reserva.confirmar();
    await this.repositorioReservas.guardar(contexto.reserva);

    const boletas = await this.generarBoletas(contexto, ahora);
    await this.repositorioBoletas.guardarLote(boletas);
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

  private async ejecutarReembolsoAutomatico(
    pago: Pago,
    contexto: ContextoPagoReserva,
    ahora: Date,
    motivoDetalle: string
  ): Promise<ResultadoConfirmacionPago> {
    const pasarelaOriginal = this.registroPasarelas.obtenerPorProveedor(pago.proveedor);
    const respuestaReembolso = await pasarelaOriginal.solicitarReembolso({
      referenciaExterna: pago.referenciaExterna,
      valorCop: pago.valorCop,
      motivo: motivoDetalle,
    });

    pago.aprobar(ahora);
    pago.marcarReembolsado(ahora);
    await this.repositorioPagos.actualizar(pago);

    if (contexto.reserva.estado === 'VIGENTE') {
      contexto.reserva.marcarVencida();
      await this.repositorioReservas.guardar(contexto.reserva);
    }

    const reembolso = Reembolso.crear({
      id: this.generarId(),
      pagoId: pago.id,
      proveedor: pago.proveedor,
      referenciaReembolso: respuestaReembolso.referenciaReembolso,
      valorCop: pago.valorCop,
      motivo: 'CONFIRMACION_TARDIA',
      estado: respuestaReembolso.completado ? 'COMPLETADO' : 'SOLICITADO',
      fechaSolicitud: ahora,
    });
    await this.repositorioPagos.guardarReembolso(reembolso);

    await this.notificarReembolsoSinAbortar(pago, contexto, motivoDetalle);

    return construirResultado(pago, {
      confirmacionTardia: true,
      reembolso,
      mensaje: motivoDetalle,
    });
  }

  private async notificarBoletasSinAbortar(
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
      console.error(
        `[boleteria] DT-01: Error enviando boletas tras confirmación para reserva ${contexto.reserva.id}:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  private async notificarReembolsoSinAbortar(
    pago: Pago,
    contexto: ContextoPagoReserva,
    motivoDetalle: string
  ): Promise<void> {
    try {
      await this.servicioMensajeria.notificarReembolsoTardio({
        compradorCorreo: contexto.reserva.comprador.correo,
        compradorDocumento: contexto.reserva.comprador.documento,
        eventoNombre: contexto.eventoNombre,
        proveedor: pago.proveedor,
        referenciaExterna: pago.referenciaExterna,
        valorCop: pago.valorCop,
        motivo: motivoDetalle,
      });
    } catch (error) {
      console.error(
        `[boleteria] DT-01: Error notificando reembolso tardío para pago ${pago.id}:`,
        error instanceof Error ? error.message : error
      );
    }
  }
}
