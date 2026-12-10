import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  confirmarPagoPorReferencia,
  DecisionPagoSimulado,
  decidirPagoSimulado,
  ResultadoPagoApi,
} from '../../servicios/pagos';
import './PasarelaSimulada.css';

const formatoCop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const MENSAJE_DECISION: Record<DecisionPagoSimulado, string> = {
  APROBADO: 'Pago aprobado por la pasarela simulada.',
  RECHAZADO: 'Pago rechazado por la pasarela simulada.',
  PENDIENTE: 'El pago quedó pendiente en la pasarela simulada.',
};

/**
 * SUB-20 (IT-07): página de checkout de la Pasarela Simulada (ADR-011).
 * Imita la página de pago de un proveedor externo. El frontend no aprueba nada por su cuenta:
 * registra la decisión en la pasarela y luego pide al backend que consulte el estado (CU-05).
 */
export function PasarelaSimulada() {
  const [searchParams] = useSearchParams();
  const referencia = searchParams.get('referencia') ?? '';
  const reservaId = searchParams.get('reservaId') ?? '';
  const valorCop = Number(searchParams.get('valorCop') ?? 0);

  const [resultado, setResultado] = useState<ResultadoPagoApi | null>(null);
  const [decision, setDecision] = useState<DecisionPagoSimulado | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decidir(estado: DecisionPagoSimulado): Promise<void> {
    setCargando(true);
    setError(null);
    try {
      await decidirPagoSimulado(referencia, estado);
      const confirmado = await confirmarPagoPorReferencia({
        proveedor: 'simulada',
        referenciaExterna: referencia,
      });
      setDecision(estado);
      setResultado(confirmado);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No fue posible registrar la decisión.');
    } finally {
      setCargando(false);
    }
  }

  if (!referencia) {
    return (
      <section className="tarjeta">
        <h2>Pasarela de pago simulada</h2>
        <p className="aviso aviso--error">
          Falta la referencia del pago. Inicia el pago desde la pantalla "Pagar reserva".
        </p>
      </section>
    );
  }

  return (
    <section className="tarjeta checkout-simulado">
      <span className="etiqueta">Pasarela simulada · modo demostración</span>
      <h2>Confirmar pago</h2>
      <p>
        Esta pantalla reemplaza la página de pago del proveedor. Elige el resultado que debe
        devolver la pasarela.
      </p>

      <dl className="checkout-simulado__datos">
        <div>
          <dt>Valor a pagar</dt>
          <dd className="checkout-simulado__valor">{formatoCop.format(valorCop)}</dd>
        </div>
        <div>
          <dt>Referencia</dt>
          <dd>
            <code>{referencia}</code>
          </dd>
        </div>
      </dl>

      {!resultado && (
        <div className="checkout-simulado__acciones">
          <button type="button" disabled={cargando} onClick={() => void decidir('APROBADO')}>
            Aprobar pago
          </button>
          <button
            type="button"
            className="btn--peligro"
            disabled={cargando}
            onClick={() => void decidir('RECHAZADO')}
          >
            Rechazar pago
          </button>
          <button
            type="button"
            className="btn--secundario"
            disabled={cargando}
            onClick={() => void decidir('PENDIENTE')}
          >
            Dejar pendiente
          </button>
        </div>
      )}

      {error && (
        <p className="aviso aviso--error" role="alert">
          {error}
        </p>
      )}

      {resultado && decision && (
        <div
          className={
            resultado.estado === 'APROBADO'
              ? 'aviso aviso--exito'
              : resultado.estado === 'PENDIENTE'
                ? 'aviso aviso--pendiente'
                : 'aviso aviso--error'
          }
          role="status"
        >
          <strong>{MENSAJE_DECISION[decision]}</strong> Estado del pago en el sistema:{' '}
          <strong>{resultado.estado}</strong>
          {resultado.boletas.length > 0 && <> · Boletas emitidas: {resultado.boletas.length}</>}
        </div>
      )}

      {resultado && reservaId && (
        <Link className="btn" to={`/reservas/${reservaId}/pago`}>
          Volver a mi reserva
        </Link>
      )}
    </section>
  );
}
