import { ErrorNoEncontrado } from '../dominio/errores-dominio';
import { Reembolso } from '../dominio/reembolso';
import {
  CancelarEvento,
  ResultadoCancelacionEvento,
  SolicitudCancelarEvento,
} from '../puertos/entrada/cancelar-evento';
import { RegistroPasarelasPago } from '../puertos/salida/pasarela-pago';
import { Reloj } from '../puertos/salida/reloj';
import { RepositorioEventos, ReservaAnuladaResumen } from '../puertos/salida/repositorio-eventos';
import { PagoAprobadoDeEvento, RepositorioPagos } from '../puertos/salida/repositorio-pagos';
import {
  NotificacionCancelacionEvento,
  ServicioMensajeria,
} from '../puertos/salida/servicio-mensajeria';

export interface DependenciasCancelarEvento {
  readonly repositorioEventos: RepositorioEventos;
  readonly repositorioPagos: RepositorioPagos;
  readonly registroPasarelas: RegistroPasarelasPago;
  readonly servicioMensajeria: ServicioMensajeria;
  readonly reloj: Reloj;
  readonly generarId?: () => string;
}

interface ResultadoReembolsoIndividual {
  readonly completado: boolean;
  readonly notificacion: NotificacionCancelacionEvento;
}

interface ResumenNotificaciones {
  readonly notificados: number;
  readonly notificacionesFallidas: number;
}

/** CU-07: cancela un evento publicado, anula reservas vigentes, reembolsa pagos aprobados y notifica. */
export class ServicioCancelarEvento implements CancelarEvento {
  private readonly generarId: () => string;

  constructor(private readonly dependencias: DependenciasCancelarEvento) {
    this.generarId = dependencias.generarId ?? (() => globalThis.crypto.randomUUID());
  }

  public async cancelar(solicitud: SolicitudCancelarEvento): Promise<ResultadoCancelacionEvento> {
    const evento = await this.dependencias.repositorioEventos.buscarPorId(solicitud.eventoId);
    if (!evento || evento.organizadorId !== solicitud.organizadorId) {
      throw new ErrorNoEncontrado('El evento no existe.');
    }

    const ahora = this.dependencias.reloj.ahora();
    evento.cancelar(ahora);

    const reservasAnuladas =
      await this.dependencias.repositorioEventos.cancelarEventoYAnularReservasVigentes(
        evento.id,
        ahora
      );
    const pagosAprobados = await this.dependencias.repositorioPagos.listarAprobadosPorEvento(
      evento.id
    );

    let reembolsosProcesados = 0;
    let reembolsosFallidos = 0;
    const notificaciones: NotificacionCancelacionEvento[] = [];

    for (const item of pagosAprobados) {
      const resultado = await this.procesarReembolsoPago(item, evento.nombre, ahora);
      if (resultado.completado) {
        reembolsosProcesados += 1;
      } else {
        reembolsosFallidos += 1;
      }
      notificaciones.push(resultado.notificacion);
    }

    for (const reserva of reservasAnuladas) {
      notificaciones.push(this.construirNotificacionReservaAnulada(reserva, evento.nombre));
    }

    const { notificados, notificacionesFallidas } = await this.enviarNotificaciones(notificaciones);

    return {
      eventoId: evento.id,
      estado: 'CANCELADO',
      fechaCancelacion: ahora.toISOString(),
      reservasAnuladas: reservasAnuladas.length,
      reembolsosProcesados,
      reembolsosFallidos,
      notificados,
      notificacionesFallidas,
    };
  }

  private async procesarReembolsoPago(
    item: PagoAprobadoDeEvento,
    eventoNombre: string,
    ahora: Date
  ): Promise<ResultadoReembolsoIndividual> {
    const { pago } = item;
    let completado = false;
    let referenciaReembolso: string | null = null;

    try {
      const pasarela = this.dependencias.registroPasarelas.obtenerPorProveedor(pago.proveedor);
      const respuesta = await pasarela.solicitarReembolso({
        referenciaExterna: pago.referenciaExterna,
        valorCop: pago.valorCop,
        motivo: 'CANCELACION_EVENTO',
      });
      completado = respuesta.completado;
      referenciaReembolso = respuesta.referenciaReembolso;
    } catch (error) {
      console.error(
        `[cancelar-evento] Error solicitando reembolso del pago ${pago.id} en ${pago.proveedor}:`,
        error
      );
    }

    const reembolso = Reembolso.crear({
      id: this.generarId(),
      pagoId: pago.id,
      proveedor: pago.proveedor,
      referenciaReembolso,
      valorCop: pago.valorCop,
      motivo: 'CANCELACION_EVENTO',
      estado: completado ? 'COMPLETADO' : 'FALLIDO',
      fechaSolicitud: ahora,
    });

    if (completado) {
      pago.marcarReembolsado(ahora);
      await this.dependencias.repositorioPagos.registrarReembolsoYActualizarPago(reembolso, pago);
    } else {
      await this.dependencias.repositorioPagos.registrarReembolsoYActualizarPago(reembolso);
    }

    return {
      completado,
      notificacion: {
        compradorCorreo: item.compradorCorreo,
        compradorDocumento: item.compradorDocumento,
        eventoNombre,
        proveedor: pago.proveedor,
        referenciaExterna: pago.referenciaExterna,
        valorCop: pago.valorCop,
        motivo: completado
          ? 'Cancelación de evento: reembolso procesado por el mismo medio de pago.'
          : 'Cancelación de evento: reembolso registrado para gestión manual por restricción de la pasarela.',
      },
    };
  }

  private construirNotificacionReservaAnulada(
    reserva: ReservaAnuladaResumen,
    eventoNombre: string
  ): NotificacionCancelacionEvento {
    return {
      compradorCorreo: reserva.compradorCorreo,
      compradorDocumento: reserva.compradorDocumento,
      eventoNombre,
      proveedor: 'N/A',
      referenciaExterna: reserva.reservaId,
      valorCop: 0,
      motivo: 'Cancelación de evento: tu reserva vigente fue anulada sin cobro.',
    };
  }

  private async enviarNotificaciones(
    notificaciones: readonly NotificacionCancelacionEvento[]
  ): Promise<ResumenNotificaciones> {
    let notificados = 0;
    let notificacionesFallidas = 0;

    for (const notificacion of notificaciones) {
      try {
        await this.dependencias.servicioMensajeria.notificarCancelacionEvento(notificacion);
        notificados += 1;
      } catch (error) {
        notificacionesFallidas += 1;
        console.error(
          `[cancelar-evento] Fallo al notificar cancelación a ${notificacion.compradorCorreo} (DT-01):`,
          error
        );
      }
    }

    return { notificados, notificacionesFallidas };
  }
}
