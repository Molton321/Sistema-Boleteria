import { FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { crearReservaApi, ResultadoReservaApi, TipoPublico } from '../../servicios/reservas';

interface OpcionDemoLocalidad {
  readonly etiqueta: string;
  readonly eventoId: string;
  readonly localidadId: string;
}

const OPCIONES_DEMO: readonly OpcionDemoLocalidad[] = [
  {
    etiqueta: 'Concierto Sinfónico — General ($20.000 COP, aforo 50)',
    eventoId: '22222222-2222-4222-8222-222222222201',
    localidadId: '33333333-3333-4333-8333-333333333301',
  },
  {
    etiqueta: 'Concierto Sinfónico — Preferencial ($40.000 COP, aforo 10)',
    eventoId: '22222222-2222-4222-8222-222222222201',
    localidadId: '33333333-3333-4333-8333-333333333302',
  },
  {
    etiqueta: 'Obra de Teatro: Voces del Campus — Platea Única ($15.000 COP, aforo 4)',
    eventoId: '22222222-2222-4222-8222-222222222202',
    localidadId: '33333333-3333-4333-8333-333333333303',
  },
];

const ETIQUETA_PUBLICO: Record<TipoPublico, string> = {
  ESTUDIANTE: 'Estudiante (50 % en 1 boleta)',
  EGRESADO: 'Egresado (30 % en 1 boleta)',
  PUBLICO_GENERAL: 'Público general (sin descuento)',
};

function formatearCop(valor: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);
}

function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return iso;
  }
  return fecha.toLocaleString('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

function ResumenReserva({ reserva }: { reserva: ResultadoReservaApi }) {
  return (
    <div
      style={{
        marginTop: '1.25rem',
        padding: '1rem',
        border: '1px solid #16a34a',
        borderRadius: '8px',
        backgroundColor: '#f0fdf4',
      }}
    >
      <h3 style={{ marginTop: 0, color: '#166534' }}>Reserva creada ({reserva.estado})</h3>
      <ul style={{ margin: '0.5rem 0', paddingLeft: '1.25rem', lineHeight: 1.7 }}>
        <li>
          <strong>ID de reserva:</strong> <code>{reserva.reservaId}</code>
        </li>
        <li>
          <strong>Tipo de público (SIA):</strong> {ETIQUETA_PUBLICO[reserva.tipoPublico]}
        </li>
        <li>
          <strong>Cantidad:</strong> {reserva.cantidad} boleta(s) ·{' '}
          <strong>Precio unitario:</strong> {formatearCop(reserva.precioUnitarioCop)}
        </li>
        <li>
          <strong>Descuento SIA aplicado:</strong> {formatearCop(reserva.descuentoAplicadoCop)}{' '}
          {reserva.usoDescuentoSia ? '(aplicado en esta reserva)' : '(no aplica / ya usado)'}
        </li>
        <li>
          <strong>Valor total a pagar:</strong> <strong>{formatearCop(reserva.valorTotalCop)}</strong>
        </li>
        <li>
          <strong>Plazo de pago (10 minutos):</strong> vence el{' '}
          <strong>{formatearFechaHora(reserva.fechaVencimiento)}</strong>
        </li>
        <li>
          <strong>Cupo disponible restante en localidad:</strong> {reserva.cupoDisponibleRestante}
        </li>
      </ul>
      <p style={{ marginBottom: 0 }}>
        <Link to={`/reservas/${reserva.reservaId}/pago`}>Continuar al pago de esta reserva →</Link>
      </p>
    </div>
  );
}

export function FormularioReserva() {
  const [searchParams] = useSearchParams();
  const [eventoId, setEventoId] = useState(
    searchParams.get('eventoId') ?? OPCIONES_DEMO[0].eventoId
  );
  const [localidadId, setLocalidadId] = useState(
    searchParams.get('localidadId') ?? OPCIONES_DEMO[0].localidadId
  );
  const [cantidad, setCantidad] = useState(1);
  const [documento, setDocumento] = useState('');
  const [correo, setCorreo] = useState('');
  const [celular, setCelular] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoReservaApi | null>(null);

  const seleccionarDemo = (indice: number) => {
    const opcion = OPCIONES_DEMO[indice];
    if (!opcion) return;
    setEventoId(opcion.eventoId);
    setLocalidadId(opcion.localidadId);
  };

  const manejarEnvio = async (evento: FormEvent) => {
    evento.preventDefault();
    setCargando(true);
    setError(null);
    setResultado(null);

    try {
      const respuesta = await crearReservaApi({
        eventoId,
        localidadId,
        cantidad,
        documento,
        correo,
        celular,
      });
      setResultado(respuesta);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No fue posible crear la reserva.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <section className="tarjeta">
      <h2>Reservar boletas (sin contraseña)</h2>
      <p>
        Las boletas quedan apartadas durante <strong>10 minutos</strong>. El descuento del SIA
        (50 % estudiante o ambos, 30 % egresado) se aplica automáticamente sobre 1 boleta por evento.
      </p>

      <div style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.25rem' }}>
          Selección rápida (eventos demo):
        </label>
        <select
          aria-label="Selección rápida de evento y localidad"
          onChange={(e) => seleccionarDemo(Number(e.target.value))}
          defaultValue="0"
          style={{ width: '100%', padding: '0.45rem' }}
        >
          {OPCIONES_DEMO.map((opcion, idx) => (
            <option key={opcion.localidadId} value={idx}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={manejarEnvio} style={{ display: 'grid', gap: '0.75rem' }}>
        <label>
          ID del Evento
          <input
            type="text"
            value={eventoId}
            onChange={(e) => setEventoId(e.target.value)}
            required
            style={{ display: 'block', width: '100%', padding: '0.45rem', marginTop: '0.2rem' }}
          />
        </label>

        <label>
          ID de la Localidad
          <input
            type="text"
            value={localidadId}
            onChange={(e) => setLocalidadId(e.target.value)}
            required
            style={{ display: 'block', width: '100%', padding: '0.45rem', marginTop: '0.2rem' }}
          />
        </label>

        <label>
          Cantidad de boletas (1 a 4)
          <input
            type="number"
            min={1}
            max={4}
            value={cantidad}
            onChange={(e) => setCantidad(Number(e.target.value))}
            required
            style={{ display: 'block', width: '120px', padding: '0.45rem', marginTop: '0.2rem' }}
          />
        </label>

        <label>
          Número de documento (SIA: 1001001001 estudiante · 1002002002 egresado · 1003003003 ambos)
          <input
            type="text"
            value={documento}
            onChange={(e) => setDocumento(e.target.value)}
            placeholder="Ej. 1001001001"
            required
            style={{ display: 'block', width: '100%', padding: '0.45rem', marginTop: '0.2rem' }}
          />
        </label>

        <label>
          Correo electrónico
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="comprador@ucaldas.edu.co"
            required
            style={{ display: 'block', width: '100%', padding: '0.45rem', marginTop: '0.2rem' }}
          />
        </label>

        <label>
          Número de celular
          <input
            type="tel"
            value={celular}
            onChange={(e) => setCelular(e.target.value)}
            placeholder="3001112233"
            required
            style={{ display: 'block', width: '100%', padding: '0.45rem', marginTop: '0.2rem' }}
          />
        </label>

        <div>
          <button
            type="submit"
            disabled={cargando}
            style={{
              padding: '0.6rem 1.25rem',
              backgroundColor: '#1d4ed8',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: cargando ? 'not-allowed' : 'pointer',
              fontWeight: 600,
            }}
          >
            {cargando ? 'Reservando...' : 'Confirmar reserva (10 min)'}
          </button>
        </div>
      </form>

      {error && (
        <p style={{ color: '#b91c1c', fontWeight: 600, marginTop: '1rem' }} role="alert">
          {error}
        </p>
      )}

      {resultado && <ResumenReserva reserva={resultado} />}
    </section>
  );
}
