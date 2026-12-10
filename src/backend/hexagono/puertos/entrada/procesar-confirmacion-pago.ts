import type { EstadoInicialPago, EstadoPago } from '../../dominio/pago';
import type { EstadoReembolso, MotivoReembolso } from '../../dominio/reembolso';
import type { BoletaEmitidaDto } from './pagar-reserva';

export interface SolicitudConfirmacionWebhook {
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly estadoReportado?: EstadoInicialPago;
}

export interface ReembolsoRegistradoDto {
  readonly reembolsoId: string;
  readonly proveedor: string;
  readonly referenciaReembolso: string | null;
  readonly valorCop: number;
  readonly motivo: MotivoReembolso;
  readonly estado: EstadoReembolso;
  readonly fechaSolicitud: string;
}

export interface ResultadoConfirmacionPago {
  readonly pagoId: string;
  readonly reservaId: string;
  readonly proveedor: string;
  readonly referenciaExterna: string;
  readonly valorCop: number;
  readonly estado: EstadoPago;
  readonly confirmacionTardia: boolean;
  readonly mensaje?: string;
  readonly boletas: readonly BoletaEmitidaDto[];
  readonly reembolso?: ReembolsoRegistradoDto;
}

export interface ProcesarConfirmacionPago {
  procesar(solicitud: SolicitudConfirmacionWebhook): Promise<ResultadoConfirmacionPago>;
}
