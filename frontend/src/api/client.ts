// Cliente HTTP da API do Render. O dashboard nunca consulta o BigQuery
// diretamente: a API expõe os marts já agregados.

import type { Filters } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const API_KEY = import.meta.env.VITE_API_KEY ?? '';

/** Usa mocks enquanto não houver URL/chave ou quando VITE_USE_MOCK=true. */
export const USE_MOCK =
  import.meta.env.VITE_USE_MOCK !== 'false' || !BASE_URL || !API_KEY;

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Converte os filtros globais em query string (period, state, category). */
export function filtersToQuery(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.period !== 'all') params.set('period', filters.period);
  if (filters.state) params.set('state', filters.state);
  if (filters.category) params.set('category', filters.category);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { Accept: 'application/json', 'X-API-Key': API_KEY },
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError('Não foi possível conectar à API.');
  }
  if (!res.ok) {
    throw new ApiError(`A API respondeu com erro ${res.status}.`, res.status);
  }
  return (await res.json()) as T;
}
