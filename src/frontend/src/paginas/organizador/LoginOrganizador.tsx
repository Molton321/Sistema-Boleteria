import { FormEvent, useEffect, useState } from 'react';
import { apiRequest } from '../../servicios/api';
import { GestionEventos } from './GestionEventos';

const CLAVE_TOKEN = 'tokenOrganizador';

interface ResultadoLogin {
  token: string;
  organizadorId: string;
  nombre: string;
  correo: string;
}

interface SesionOrganizador {
  organizadorId: string;
  correo: string;
}

export function obtenerTokenOrganizador(): string | null {
  return sessionStorage.getItem(CLAVE_TOKEN);
}

export function encabezadoAutorizacion(): Record<string, string> {
  const token = obtenerTokenOrganizador();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function LoginOrganizador() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [sesion, setSesion] = useState<SesionOrganizador | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (!obtenerTokenOrganizador()) {
      return;
    }
    apiRequest<SesionOrganizador>('/organizador/sesion', { headers: encabezadoAutorizacion() })
      .then(setSesion)
      .catch(() => {
        sessionStorage.removeItem(CLAVE_TOKEN);
        setSesion(null);
      });
  }, []);

  async function iniciarSesion(evento: FormEvent) {
    evento.preventDefault();
    setCargando(true);
    setError(null);
    try {
      const resultado = await apiRequest<ResultadoLogin>('/organizador/login', {
        method: 'POST',
        body: JSON.stringify({ correo, contrasena }),
      });
      sessionStorage.setItem(CLAVE_TOKEN, resultado.token);
      setSesion({ organizadorId: resultado.organizadorId, correo: resultado.correo });
      setContrasena('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible iniciar sesión.');
    } finally {
      setCargando(false);
    }
  }

  function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_TOKEN);
    setSesion(null);
  }

  if (sesion) {
    return (
      <>
        <section className="tarjeta">
          <h2>Panel de Organizador</h2>
          <p>
            Sesión iniciada como <strong>{sesion.correo}</strong>.
          </p>
          <button type="button" className="btn--secundario" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </section>
        <GestionEventos cabeceras={encabezadoAutorizacion()} />
      </>
    );
  }

  return (
    <section className="tarjeta">
      <h2>Iniciar sesión como organizador</h2>
      <form onSubmit={iniciarSesion} style={{ display: 'grid', gap: '0.75rem', maxWidth: 360 }}>
        <label>
          Correo
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
            autoComplete="username"
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            required
            autoComplete="current-password"
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <button type="submit" disabled={cargando}>
          {cargando ? 'Verificando...' : 'Ingresar'}
        </button>
        {error && (
          <p role="alert" style={{ color: 'var(--error)', margin: 0 }}>
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
