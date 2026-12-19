import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
});

/** Extrae el mensaje de error que devuelve FastAPI (`detail`) o usa uno genérico. */
export function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'No se pudo conectar con el servidor. ¿Está el backend en marcha?';
    const detail = err.response.data?.detail;
    if (typeof detail === 'string') return detail;
  }
  return fallback;
}
