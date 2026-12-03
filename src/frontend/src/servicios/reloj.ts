import { apiRequest } from './api';

export interface EstadoReloj {
  modo: 'system' | 'controllable';
  ahora: string;
}

export function obtenerEstadoReloj(): Promise<EstadoReloj> {
  return apiRequest<EstadoReloj>('/reloj');
}

export function adelantarReloj(minutos: number): Promise<EstadoReloj> {
  return apiRequest<EstadoReloj>('/reloj/adelantar', {
    method: 'POST',
    body: JSON.stringify({ minutos }),
  });
}

export function fijarReloj(fechaIso: string): Promise<EstadoReloj> {
  return apiRequest<EstadoReloj>('/reloj/fijar', {
    method: 'POST',
    body: JSON.stringify({ fechaIso }),
  });
}

export function reiniciarReloj(): Promise<EstadoReloj> {
  return apiRequest<EstadoReloj>('/reloj/reiniciar', {
    method: 'POST',
  });
}
