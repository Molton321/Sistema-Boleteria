import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../servicios/api';

interface LocalidadCartelera {
  id: string;
  nombre: string;
  aforo: number;
  precioCop: number;
  cupoDisponible: number;
}

interface EventoCartelera {
  id: string;
  nombre: string;
  fechaHoraInicio: string;
  lugar: string;
  ventaAbierta: boolean;
  localidades: LocalidadCartelera[];
}

const formatoCop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

function formatearFecha(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Bogota',
  }).format(new Date(iso));
}

function textoCupo(localidad: LocalidadCartelera): string {
  return localidad.cupoDisponible > 0 ? `${localidad.cupoDisponible} disponibles` : 'Agotada';
}

export function CarteleraEventos() {
  const [eventos, setEventos] = useState<EventoCartelera[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<EventoCartelera[]>('/eventos')
      .then(setEventos)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo cargar la cartelera.'));
  }, []);

  if (error) {
    return (
      <section className="tarjeta">
        <p role="alert">{error}</p>
      </section>
    );
  }

  if (!eventos) {
    return (
      <section className="tarjeta">
        <p>Cargando cartelera...</p>
      </section>
    );
  }

  if (eventos.length === 0) {
    return (
      <section className="tarjeta">
        <h2>Cartelera de eventos culturales</h2>
        <p>No hay eventos publicados por ahora.</p>
      </section>
    );
  }

  return (
    <>
      <h2>Cartelera de eventos culturales</h2>
      {eventos.map((evento) => (
        <section key={evento.id} className="tarjeta" data-evento={evento.nombre}>
          <h3 style={{ marginTop: 0 }}>{evento.nombre}</h3>
          <p style={{ margin: '0 0 0.5rem' }}>
            {formatearFecha(evento.fechaHoraInicio)} · {evento.lugar}
          </p>
          {!evento.ventaAbierta && (
            <p style={{ color: 'var(--error)', fontWeight: 600, margin: '0 0 0.5rem' }}>
              Venta cerrada: el evento ya comenzó.
            </p>
          )}
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th>Localidad</th>
                <th>Precio</th>
                <th>Cupo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {evento.localidades.map((localidad) => (
                <tr key={localidad.id} style={{ borderTop: '1px solid var(--borde-suave)' }}>
                  <td>{localidad.nombre}</td>
                  <td>{formatoCop.format(localidad.precioCop)}</td>
                  <td>{textoCupo(localidad)}</td>
                  <td>
                    {evento.ventaAbierta && localidad.cupoDisponible > 0 && (
                      <Link
                        to={`/reservar?eventoId=${evento.id}&localidadId=${localidad.id}`}
                      >
                        Reservar
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}
