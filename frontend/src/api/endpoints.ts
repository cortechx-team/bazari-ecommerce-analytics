// A aplicação consome somente o cubo agregado publicado em public/data.

import type { Query } from './cache';
import {
  commercialFromCube,
  dashboardCube,
  filtersFromCube,
  logisticsFromCube,
  metaFromCube,
  overviewFromCube,
} from './dashboardCube';
import type {
  CommercialData,
  FilterOptions,
  Filters,
  LogisticsData,
  Meta,
  OverviewData,
} from './types';

const keyOf = (route: string, filters?: Filters) => {
  if (!filters) return route;
  const search = new URLSearchParams();
  if (filters.period !== 'all') search.set('period', filters.period);
  if (filters.state) search.set('state', filters.state);
  if (filters.category) search.set('category', filters.category);
  return `${route}?${search.toString()}`;
};

export const metaQuery = (): Query<Meta> => ({
  key: keyOf('/meta'),
  fn: async () => metaFromCube(await dashboardCube()),
});

export const filterOptionsQuery = (): Query<FilterOptions> => ({
  key: keyOf('/filters'),
  fn: async () => filtersFromCube(await dashboardCube()),
});

export const overviewQuery = (filters: Filters): Query<OverviewData> => ({
  key: keyOf('/overview', filters),
  fn: async () => overviewFromCube(await dashboardCube(), filters),
});

export const commercialQuery = (filters: Filters): Query<CommercialData> => ({
  key: keyOf('/commercial', filters),
  fn: async () => commercialFromCube(await dashboardCube(), filters),
});

export const logisticsQuery = (filters: Filters): Query<LogisticsData> => ({
  key: keyOf('/logistics', filters),
  fn: async () => logisticsFromCube(await dashboardCube(), filters),
});

/** Consulta de cada página, para pré-carregar a partir da navegação. */
export const PAGE_QUERIES: Record<string, (filters: Filters) => Query<unknown>> = {
  '/visao-geral': overviewQuery,
  '/comercial': commercialQuery,
  '/logistica': logisticsQuery,
};
