import { FormEvent, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  confirmarPagoPorReferencia,
  consultarEstadoPago,
  iniciarPagoReserva,
  ResultadoPagoApi,
} from '../../servicios/pagos';
import './PagoYBoletas.css';

function formatearCop(valor: number): string {
  return `$${valor.toLocaleString('es-CO')} COP`;
}

export function PagoYBoletas() {
  const { reservaId: reservaParam } = useParams<{ reservaId?: string }>();
  const [searchParams] = useSearchParams();

  const [reservaId, setReservaId] = useState<string>(
    reservaParam ?? searchParams.get('reservaId') ?? ''
  );
  const [resultado, setResultado] = useState<ResultadoPagoApi | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const estaPendiente = resultado?.estado === 'PENDIENTE';
  const estaAprobado = resultado?.estado === 'APROBADO';
  const estaReembolsado = resultado?.estado === 'REEMBOLSADO';
  const bloqueoNuevoIntento = cargando || estaPendiente || estaAprobado;

  async function manejarInicioPago(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    const idLimpio = reservaId.trim();
    if (!idLimpio) {
      setError('Ingresa el identificador de la reserva para continuar con el pago.');
      return;
    }

    setCargando(true);
    setError(null);
    try {
      const respuesta = await iniciarPagoReserva(idLimpio, {
        urlRetorno: `${window.location.origin}/pago?reservaId=${encodeURIComponent(idLimpio)}`,
      });
      setResultado(respuesta);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar el pago.');
    } finally {
      setCargando(false);
    }
  }

  async function manejarActualizarEstado(): Promise<void> {
    if (!resultado) {
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const actualizado = await consultarEstadoPago(resultado.pagoId);
      setResultado(actualizado);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No fue posible consultar el estado del pago.');
    } finally {
      setCargando(false);
    }
  }

  async function manejarConfirmarConPasarela(): Promise<void> {
    if (!resultado) {
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const confirmado = await confirmarPagoPorReferencia({
        proveedor: resultado.proveedor,
        referenciaExterna: searchParams.get('ref_payco') ?? resultado.referenciaExterna,
      });
      setResultado(confirmado);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No fue posible verificar el pago en la pasarela.'
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="tarjeta pago-seccion">
      <div className="pago-encabezado">
        <h2>Pagar reserva y obtener boletas con QR</h2>
        <p className="pago-subtitulo">
          Completa tu compra dentro del plazo de 10 minutos. Si un pago queda pendiente, el sistema
          bloquea nuevos intentos para evitar cobros duplicados.
        </p>
      </div>

      <form className="pago-formulario" onSubmit={manejarInicioPago}>
        <div className="pago-campo">
          <label htmlFor="reserva-id">ID de la reserva</label>
          <input
            id="reserva-id"
            type="text"
            value={reservaId}
            onChange={(e) => setReservaId(e.target.value)}
            placeholder="Ej. 22222222-2222-4222-8222-222222222201"
            disabled={bloqueoNuevoIntento}
          />
        </div>
        <button type="submit" className="pago-btn pago-btn--primario" disabled={bloqueoNuevoIntento}>
          {cargando
            ? 'Procesando...'
            : resultado?.estado === 'RECHAZADO'
              ? 'Reintentar pago'
              : 'Iniciar pago'}
        </button>
      </form>

      {error && (
        <div className="pago-alerta pago-alerta--error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      {resultado && (
        <div className="pago-resumen">
          <div className="pago-resumen__cabecera">
            <strong>Resumen de la transacción</strong>
            <span className={`pago-badge pago-badge--${resultado.estado}`}>{resultado.estado}</span>
          </div>

          <dl className="pago-resumen__grid">
            <div className="pago-resumen__item">
              <dt>Proveedor activo</dt>
              <dd>{resultado.proveedor}</dd>
            </div>
            <div className="pago-resumen__item">
              <dt>Referencia externa</dt>
              <dd>{resultado.referenciaExterna}</dd>
            </div>
            <div className="pago-resumen__item">
              <dt>Valor total</dt>
              <dd>{formatearCop(resultado.valorCop)}</dd>
            </div>
          </dl>

          {estaPendiente && (
            <div className="pago-alerta pago-alerta--pendiente" role="status">
              <strong>Pago pendiente en curso:</strong> se bloquearon nuevos intentos de cobro para
              evitar doble pago. El reloj de 10 minutos de tu reserva sigue corriendo.
            </div>
          )}

          {resultado.estado === 'RECHAZADO' && (
            <div className="pago-alerta pago-alerta--rechazado" role="status">
              <strong>Pago rechazado:</strong> tu reserva permanece vigente dentro de los 10
              minutos. Puedes pulsar <em>Reintentar pago</em>.
            </div>
          )}

          {estaAprobado && (
            <div className="pago-alerta pago-alerta--aprobado" role="status">
              <strong>
                {resultado.confirmacionTardia
                  ? '¡Pago aprobado por confirmación tardía!'
                  : '¡Pago aprobado!'}
              </strong>{' '}
              {resultado.confirmacionTardia
                ? 'Aunque venció el plazo de 10 minutos, aún había cupo antes del inicio del evento: tu reserva fue confirmada y tus boletas QR fueron emitidas y enviadas a tu correo.'
                : 'Tu reserva fue confirmada, tus boletas fueron emitidas con código único y enviadas a tu correo electrónico.'}
            </div>
          )}

          {estaReembolsado && (
            <div className="pago-alerta pago-alerta--rechazado" role="status">
              <strong>Reembolso automático tramitado:</strong>{' '}
              {resultado.mensaje ??
                'La confirmación llegó fuera de vigencia sin cupo disponible o tras la hora de inicio del evento. El pago fue reembolsado automáticamente por el mismo medio original y se envió notificación a tu correo.'}
              {resultado.reembolso && (
                <p>
                  Proveedor: <strong>{resultado.reembolso.proveedor}</strong> · Valor:{' '}
                  <strong>{formatearCop(resultado.reembolso.valorCop)}</strong> · Motivo:{' '}
                  <code>{resultado.reembolso.motivo}</code> · Estado:{' '}
                  <strong>{resultado.reembolso.estado}</strong>
                  {resultado.reembolso.referenciaReembolso
                    ? ` · Ref.: ${resultado.reembolso.referenciaReembolso}`
                    : ''}
                </p>
              )}
            </div>
          )}

          {estaPendiente && (
            <div className="pago-acciones">
              {resultado.urlCheckout && (
                <a
                  href={resultado.urlCheckout}
                  target="_blank"
                  rel="noreferrer"
                  className="pago-btn pago-btn--primario"
                >
                  Abrir pasarela ({resultado.proveedor})
                </a>
              )}
              <button
                type="button"
                className="pago-btn pago-btn--secundario"
                onClick={manejarActualizarEstado}
                disabled={cargando}
              >
                Actualizar estado
              </button>
              <button
                type="button"
                className="pago-btn pago-btn--secundario"
                onClick={manejarConfirmarConPasarela}
                disabled={cargando}
              >
                Verificar referencia en pasarela
              </button>
            </div>
          )}
        </div>
      )}

      {resultado && resultado.boletas.length > 0 && (
        <div className="boletas-bloque">
          <h3>Tus boletas digitales ({resultado.boletas.length})</h3>
          <div className="boletas-grid">
            {resultado.boletas.map((boleta, indice) => (
              <article key={boleta.boletaId} className="boleta-card">
                <p className="boleta-card__titulo">Boleta #{indice + 1}</p>
                <img
                  src={boleta.imagenQR}
                  alt={`Código QR boleta ${boleta.codigoUnico}`}
                  className="boleta-card__qr"
                />
                <span className="boleta-card__codigo">{boleta.codigoUnico}</span>
                <p className="boleta-card__fecha">
                  Emitida: {new Date(boleta.fechaEmision).toLocaleString('es-CO')}
                </p>
                <a
                  href={boleta.imagenQR}
                  download={`boleta-${boleta.codigoUnico}.png`}
                  className="pago-btn pago-btn--secundario"
                >
                  Descargar QR (PNG)
                </a>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
