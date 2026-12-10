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

/** Solo para dibujar la barra: el cupo real lo calcula el backend (CU-03). */
function porcentajeCupo(localidad: LocalidadCartelera): number {
  if (localidad.aforo <= 0) return 0;
  return Math.round((localidad.cupoDisponible / localidad.aforo) * 100);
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
      <div className="cartelera">
        {eventos.map((evento) => (
          <section key={evento.id} className="tarjeta evento" data-evento={evento.nombre}>
            <header className="evento__cabecera">
              <h3 className="evento__nombre">{evento.nombre}</h3>
              <span className={evento.ventaAbierta ? 'etiqueta etiqueta--exito' : 'etiqueta etiqueta--error'}>
                {evento.ventaAbierta ? 'Venta abierta' : 'Venta cerrada'}
              </span>
            </header>
            <p className="evento__detalle">
              {formatearFecha(evento.fechaHoraInicio)} · {evento.lugar}
            </p>
            {!evento.ventaAbierta && (
              <p className="aviso aviso--error">Venta cerrada: el evento ya comenzó.</p>
            )}
            <ul className="localidades">
              {evento.localidades.map((localidad) => (
                <li key={localidad.id} className="localidad">
                  <div className="localidad__info">
                    <span className="localidad__nombre">{localidad.nombre}</span>
                    <span className="localidad__precio">{formatoCop.format(localidad.precioCop)}</span>
                  </div>
                  <div className="localidad__cupo">
                    <div
                      className="localidad__barra"
                      role="presentation"
                      style={{ width: `${porcentajeCupo(localidad)}%` }}
                    />
                  </div>
                  <span className="localidad__texto-cupo">{textoCupo(localidad)}</span>
                  {evento.ventaAbierta && localidad.cupoDisponible > 0 && (
                    <Link
                      className="btn"
                      to={`/reservar?eventoId=${evento.id}&localidadId=${localidad.id}`}
                    >
                      Reservar
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
