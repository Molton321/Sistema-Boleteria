import { FormEvent, useEffect, useState } from 'react';
import {
  adelantarReloj,
  EstadoReloj,
  fijarReloj,
  obtenerEstadoReloj,
  reiniciarReloj,
} from '../servicios/reloj';

function formatearHoraBogota(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'America/Bogota',
  }).format(new Date(iso));
}

export function BarraReloj() {
  const [estado, setEstado] = useState<EstadoReloj | null>(null);
  const [fechaInput, setFechaInput] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerEstadoReloj()
      .then(setEstado)
      .catch(() => {
        setEstado(null);
      });
  }, []);

  if (!estado || estado.modo !== 'controllable') {
    return null;
  }

  async function ejecutarAccion(accion: () => Promise<EstadoReloj>) {
    setCargando(true);
    setError(null);
    try {
      const nuevoEstado = await accion();
      setEstado(nuevoEstado);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el reloj.');
    } finally {
      setCargando(false);
    }
  }

  function manejarFijar(evento: FormEvent) {
    evento.preventDefault();
    if (!fechaInput) return;
    const fechaIso = new Date(fechaInput).toISOString();
    void ejecutarAccion(() => fijarReloj(fechaIso));
  }

  return (
    <aside className="barra-reloj" aria-label="Control de reloj simulado">
      <div className="barra-reloj__info">
        <strong>Reloj controlable:</strong>{' '}
        <span>{formatearHoraBogota(estado.ahora)}</span>
      </div>

      <div className="barra-reloj__controles">
        <button
          type="button"
          disabled={cargando}
          onClick={() => void ejecutarAccion(() => adelantarReloj(5))}
        >
          +5 min
        </button>
        <button
          type="button"
          disabled={cargando}
          onClick={() => void ejecutarAccion(() => adelantarReloj(11))}
        >
          +11 min
        </button>

        <form className="barra-reloj__form" onSubmit={manejarFijar}>
          <input
            type="datetime-local"
            value={fechaInput}
            onChange={(e) => setFechaInput(e.target.value)}
            aria-label="Fijar fecha y hora del reloj"
          />
          <button type="submit" disabled={cargando || !fechaInput}>
            Fijar hora
          </button>
        </form>

        <button
          type="button"
          disabled={cargando}
          onClick={() => void ejecutarAccion(reiniciarReloj)}
        >
          Reiniciar
        </button>
      </div>

      {error && <p className="barra-reloj__error">{error}</p>}
    </aside>
  );
}
