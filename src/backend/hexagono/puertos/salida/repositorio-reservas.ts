import { Reserva } from '../../dominio/reserva';

export type EstadoEventoParaReserva = 'BORRADOR' | 'PUBLICADO' | 'CANCELADO';

export interface ContextoLocalidadBloqueada {
  readonly eventoId: string;
  readonly eventoEstado: EstadoEventoParaReserva;
  readonly eventoFechaHoraInicio: Date;
  readonly localidadId: string;
  readonly localidadAforo: number;
  readonly localidadPrecioCop: number;
  readonly boletasPagadasLocalidad: number;
  readonly boletasReservadasVigentesLocalidad: number;
  readonly boletasCompradorEnEvento: number;
  readonly yaUsoDescuentoEnEvento: boolean;
}

export type GuardarReservaEnTransaccion = (reserva: Reserva) => Promise<void>;

export type OperacionTransaccionalReserva<T> = (
  contexto: ContextoLocalidadBloqueada,
  guardarReserva: GuardarReservaEnTransaccion
) => Promise<T>;

export interface RepositorioReservas {
  /**
   * Ejecuta la operación dentro de una transacción atómica serializada por localidad,
   * evaluando vigencias exclusivamente contra el instante `ahora` provisto por el puerto Reloj.
   * Si la localidad o su evento no existen, el adaptador debe lanzar ErrorNoEncontrado.
   */
  ejecutarConBloqueoDeLocalidad<T>(
    eventoId: string,
    localidadId: string,
    documentoComprador: string,
    ahora: Date,
    operacion: OperacionTransaccionalReserva<T>
  ): Promise<T>;

  obtenerPorId(reservaId: string): Promise<Reserva | null>;

  guardar(reserva: Reserva): Promise<void>;
}
