import { FormEvent, useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../servicios/api';

interface LocalidadEvento {
  id?: string;
  nombre: string;
  aforo: number;
  precioCop: number;
}

interface EventoOrganizador {
  id: string;
  nombre: string;
  fechaHoraInicio: string;
  lugar: string;
  estado: string;
  localidades: LocalidadEvento[];
}

interface FormularioEvento {
  nombre: string;
  fechaHoraLocal: string;
  lugar: string;
  localidades: LocalidadEvento[];
}

interface ResultadoCancelacionEvento {
  eventoId: string;
  estado: string;
  fechaCancelacion: string;
  reservasAnuladas: number;
  reembolsosProcesados: number;
  reembolsosFallidos: number;
  notificados: number;
  notificacionesFallidas: number;
}

const FORMULARIO_VACIO: FormularioEvento = {
  nombre: '',
  fechaHoraLocal: '',
  lugar: '',
  localidades: [{ nombre: 'General', aforo: 100, precioCop: 20000 }],
};

const DESFASE_BOGOTA_MS = 5 * 60 * 60 * 1000;

/** La hora se captura y se muestra en hora de Colombia (UTC-5, sin horario de verano). */
function isoAHoraLocalBogota(iso: string): string {
  return new Date(new Date(iso).getTime() - DESFASE_BOGOTA_MS).toISOString().slice(0, 16);
}

function horaLocalBogotaAIso(valor: string): string {
  return `${valor}:00-05:00`;
}

function formatearFecha(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Bogota',
  }).format(new Date(iso));
}

const formatoCop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/** Color de la etiqueta según el estado del evento (solo presentación). */
function claseEstado(estado: string): string {
  if (estado === 'PUBLICADO') return 'etiqueta etiqueta--exito';
  if (estado === 'CANCELADO') return 'etiqueta etiqueta--error';
  return 'etiqueta etiqueta--neutra';
}

export function GestionEventos({ cabeceras }: { cabeceras: Record<string, string> }) {
  const [eventos, setEventos] = useState<EventoOrganizador[]>([]);
  const [formulario, setFormulario] = useState<FormularioEvento>(FORMULARIO_VACIO);
  const [eventoEditadoId, setEventoEditadoId] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);

  const cargarEventos = useCallback(() => {
    apiRequest<EventoOrganizador[]>('/organizador/eventos', { headers: cabeceras })
      .then(setEventos)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudieron cargar los eventos.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cabeceras.Authorization]);

  useEffect(cargarEventos, [cargarEventos]);

  function editar(evento: EventoOrganizador) {
    setEventoEditadoId(evento.id);
    setFormulario({
      nombre: evento.nombre,
      fechaHoraLocal: isoAHoraLocalBogota(evento.fechaHoraInicio),
      lugar: evento.lugar,
      localidades: evento.localidades.map((localidad) => ({ ...localidad })),
    });
    setMensaje(null);
    setError(null);
  }

  function limpiarFormulario() {
    setEventoEditadoId(null);
    setFormulario(FORMULARIO_VACIO);
  }

  function cambiarLocalidad(indice: number, cambios: Partial<LocalidadEvento>) {
    setFormulario((actual) => ({
      ...actual,
      localidades: actual.localidades.map((localidad, i) => (i === indice ? { ...localidad, ...cambios } : localidad)),
    }));
  }

  function agregarLocalidad() {
    setFormulario((actual) => ({
      ...actual,
      localidades: [...actual.localidades, { nombre: '', aforo: 1, precioCop: 0 }],
    }));
  }

  function quitarLocalidad(indice: number) {
    setFormulario((actual) => ({
      ...actual,
      localidades: actual.localidades.filter((_, i) => i !== indice),
    }));
  }

  async function publicar(evento: EventoOrganizador) {
    setMensaje(null);
    setError(null);
    try {
      await apiRequest(`/organizador/eventos/${evento.id}/publicar`, { method: 'POST', headers: cabeceras });
      setMensaje(`"${evento.nombre}" quedó publicado en la cartelera.`);
      if (eventoEditadoId === evento.id) {
        limpiarFormulario();
      }
      cargarEventos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar el evento.');
    }
  }

  async function cancelar(evento: EventoOrganizador) {
    const confirmado = window.confirm(
      `¿Seguro que deseas cancelar "${evento.nombre}"? Se anularán las reservas vigentes, se solicitarán reembolsos por el mismo medio de pago y se notificará a los compradores.`
    );
    if (!confirmado) {
      return;
    }
    setCancelandoId(evento.id);
    setMensaje(null);
    setError(null);
    try {
      const resumen = await apiRequest<ResultadoCancelacionEvento>(
        `/organizador/eventos/${evento.id}/cancelar`,
        { method: 'POST', headers: cabeceras }
      );
      setMensaje(
        `"${evento.nombre}" fue cancelado. Reservas anuladas: ${resumen.reservasAnuladas} · ` +
          `Reembolsos procesados: ${resumen.reembolsosProcesados}` +
          (resumen.reembolsosFallidos > 0 ? ` (fallidos: ${resumen.reembolsosFallidos})` : '') +
          ` · Notificados: ${resumen.notificados}` +
          (resumen.notificacionesFallidas > 0 ? ` (fallidas: ${resumen.notificacionesFallidas})` : '') +
          '.'
      );
      cargarEventos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar el evento.');
    } finally {
      setCancelandoId(null);
    }
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    setGuardando(true);
    setMensaje(null);
    setError(null);
    const cuerpo = JSON.stringify({
      nombre: formulario.nombre,
      fechaHoraInicio: horaLocalBogotaAIso(formulario.fechaHoraLocal),
      lugar: formulario.lugar,
      localidades: formulario.localidades,
    });
    try {
      if (eventoEditadoId) {
        await apiRequest(`/organizador/eventos/${eventoEditadoId}`, { method: 'PUT', headers: cabeceras, body: cuerpo });
        setMensaje('Borrador actualizado.');
      } else {
        await apiRequest('/organizador/eventos', { method: 'POST', headers: cabeceras, body: cuerpo });
        setMensaje('Evento guardado en borrador.');
      }
      limpiarFormulario();
      cargarEventos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el evento.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <section className="tarjeta">
        <h2>{eventoEditadoId ? 'Editar evento en borrador' : 'Nuevo evento en borrador'}</h2>
        <form onSubmit={guardar} style={{ display: 'grid', gap: '0.75rem' }}>
          <label>
            Nombre
            <input value={formulario.nombre} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} required style={{ display: 'block', width: '100%' }} />
          </label>
          <label>
            Fecha y hora de inicio (hora de Colombia)
            <input type="datetime-local" value={formulario.fechaHoraLocal} onChange={(e) => setFormulario({ ...formulario, fechaHoraLocal: e.target.value })} required style={{ display: 'block' }} />
          </label>
          <label>
            Lugar
            <input value={formulario.lugar} onChange={(e) => setFormulario({ ...formulario, lugar: e.target.value })} required style={{ display: 'block', width: '100%' }} />
          </label>

          <fieldset style={{ display: 'grid', gap: '0.5rem' }}>
            <legend>Localidades</legend>
            {formulario.localidades.map((localidad, indice) => (
              <div key={localidad.id ?? `nueva-${indice}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'end', flexWrap: 'wrap' }}>
                <label>
                  Nombre
                  <input value={localidad.nombre} onChange={(e) => cambiarLocalidad(indice, { nombre: e.target.value })} required style={{ display: 'block' }} />
                </label>
                <label>
                  Aforo
                  <input type="number" value={localidad.aforo} onChange={(e) => cambiarLocalidad(indice, { aforo: Number(e.target.value) })} style={{ display: 'block', width: '7rem' }} />
                </label>
                <label>
                  Precio (COP)
                  <input type="number" value={localidad.precioCop} onChange={(e) => cambiarLocalidad(indice, { precioCop: Number(e.target.value) })} style={{ display: 'block', width: '9rem' }} />
                </label>
                <button type="button" className="btn--peligro" onClick={() => quitarLocalidad(indice)}>
                  Quitar
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn--secundario"
              onClick={agregarLocalidad}
              style={{ justifySelf: 'start' }}
            >
              Agregar localidad
            </button>
          </fieldset>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" disabled={guardando}>
              {guardando ? 'Guardando...' : 'Guardar borrador'}
            </button>
            {eventoEditadoId && (
              <button type="button" className="btn--secundario" onClick={limpiarFormulario}>
                Cancelar edición
              </button>
            )}
          </div>
          {mensaje && <p style={{ color: 'var(--exito)', margin: 0 }}>{mensaje}</p>}
          {error && (
            <p role="alert" style={{ color: 'var(--error)', margin: 0 }}>
              {error}
            </p>
          )}
        </form>
      </section>

      <section className="tarjeta">
        <h2>Mis eventos</h2>
        {eventos.length === 0 ? (
          <p>Todavía no hay eventos.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th>Evento</th>
                <th>Inicio</th>
                <th>Estado</th>
                <th>Localidades</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {eventos.map((evento) => (
                <tr key={evento.id} style={{ borderTop: '1px solid var(--borde-suave)', verticalAlign: 'top' }}>
                  <td>
                    <strong>{evento.nombre}</strong>
                    <br />
                    {evento.lugar}
                  </td>
                  <td>{formatearFecha(evento.fechaHoraInicio)}</td>
                  <td>
                    <span className={claseEstado(evento.estado)}>{evento.estado}</span>
                  </td>
                  <td>
                    {evento.localidades.map((localidad) => (
                      <div key={localidad.id}>
                        {localidad.nombre}: {localidad.aforo} · {formatoCop.format(localidad.precioCop)}
                      </div>
                    ))}
                  </td>
                  <td>
                    {evento.estado === 'BORRADOR' ? (
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button type="button" className="btn--secundario" onClick={() => editar(evento)}>
                          Editar
                        </button>
                        <button type="button" onClick={() => publicar(evento)}>
                          Publicar
                        </button>
                      </div>
                    ) : evento.estado === 'PUBLICADO' ? (
                      <div style={{ display: 'grid', gap: '0.25rem', justifyItems: 'start' }}>
                        <small>Localidades bloqueadas</small>
                        <button
                          type="button"
                          className="btn--peligro"
                          onClick={() => cancelar(evento)}
                          disabled={cancelandoId === evento.id}
                        >
                          {cancelandoId === evento.id ? 'Cancelando...' : 'Cancelar evento'}
                        </button>
                      </div>
                    ) : (
                      <small>Evento cancelado</small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
