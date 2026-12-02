const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:3000/api';

export interface EstadoSaludApi {
  estado: string;
  baseDatos: string;
  clockMode: string;
  paymentGateway: string;
  messagingProvider: string;
}

export async function apiRequest<T>(
  ruta: string,
  opciones: RequestInit = {}
): Promise<T> {
  const respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      ...(opciones.headers ?? {}),
    },
  });

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const mensaje =
      (datos && typeof datos.mensaje === 'string' && datos.mensaje) ||
      `Error HTTP ${respuesta.status}`;
    throw new Error(mensaje);
  }
  return datos as T;
}

export function consultarSaludApi(): Promise<EstadoSaludApi> {
  return apiRequest<EstadoSaludApi>('/salud');
}
