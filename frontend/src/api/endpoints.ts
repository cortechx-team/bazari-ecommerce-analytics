// Um endpoint por página. Para ligar a API real basta configurar
// VITE_API_BASE_URL, VITE_API_KEY e VITE_USE_MOCK=false — as telas não mudam.
// Cada função devolve uma consulta { key, fn } que passa pelo cache (api/cache.ts).

import type { Query } from './cache';
import { apiGet, filtersToQuery, USE_MOCK } from './client';
import type {
  CommercialData,
  FilterOptions,
  Filters,
  LogisticsData,
  Meta,
  OverviewData,
} from './types';
import * as mock from '../mocks/data';

/** Latência simulada dos dados de exemplo (a API real terá a sua). */
const MOCK_LATENCY_MS = 150;

function fromMock<T>(build: () => T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(build()), MOCK_LATENCY_MS));
}

const keyOf = (route: string, filters?: Filters) => (filters ? `${route}${filtersToQuery(filters)}` : route);

export const metaQuery = (): Query<Meta> => ({
  key: keyOf('/meta'),
  fn: (signal) => (USE_MOCK ? fromMock(() => mock.meta) : apiGet<Meta>('/meta', signal)),
});

export const filterOptionsQuery = (): Query<FilterOptions> => ({
  key: keyOf('/filters'),
  fn: (signal) => (USE_MOCK ? fromMock(() => mock.filterOptions) : apiGet<FilterOptions>('/filters', signal)),
});

export const overviewQuery = (filters: Filters): Query<OverviewData> => ({
  key: keyOf('/overview', filters),
  fn: (signal) =>
    USE_MOCK
      ? fromMock(() => mock.overview(filters))
      : apiGet<OverviewData>(`/overview${filtersToQuery(filters)}`, signal),
});

export const commercialQuery = (filters: Filters): Query<CommercialData> => ({
  key: keyOf('/commercial', filters),
  fn: (signal) =>
    USE_MOCK
      ? fromMock(() => mock.commercial(filters))
      : apiGet<CommercialData>(`/commercial${filtersToQuery(filters)}`, signal),
});

export const logisticsQuery = (filters: Filters): Query<LogisticsData> => ({
  key: keyOf('/logistics', filters),
  fn: (signal) =>
    USE_MOCK
      ? fromMock(() => mock.logistics(filters))
      : apiGet<LogisticsData>(`/logistics${filtersToQuery(filters)}`, signal),
});

/** Consulta de cada página, para pré-carregar a partir da navegação. */
export const PAGE_QUERIES: Record<string, (filters: Filters) => Query<unknown>> = {
  '/visao-geral': overviewQuery,
  '/comercial': commercialQuery,
  '/logistica': logisticsQuery,
};
