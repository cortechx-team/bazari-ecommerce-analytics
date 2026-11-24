// Filtros globais (período, estado, categoria) compartilhados pelas 3 páginas.
// Ficam na URL (?period=2017&state=SP) para que um link já abra filtrado.

import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Filters, PeriodPreset } from '../api/types';

const PERIODS: PeriodPreset[] = ['all', '2016', '2017', '2018', 'last-12m'];

interface FiltersContextValue {
  filters: Filters;
  setFilter: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  clearFilters: () => void;
  activeCount: number;
}

const FiltersContext = createContext<FiltersContextValue | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();

  const filters = useMemo<Filters>(() => {
    const period = params.get('period') as PeriodPreset | null;
    return {
      period: period && PERIODS.includes(period) ? period : 'all',
      state: params.get('state'),
      category: params.get('category'),
    };
  }, [params]);

  const setFilter = useCallback<FiltersContextValue['setFilter']>(
    (key, value) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === null || value === 'all' || value === '') next.delete(key);
          else next.set(key, String(value));
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const clearFilters = useCallback(() => setParams({}, { replace: true }), [setParams]);

  const activeCount =
    (filters.period !== 'all' ? 1 : 0) + (filters.state ? 1 : 0) + (filters.category ? 1 : 0);

  const value = useMemo(
    () => ({ filters, setFilter, clearFilters, activeCount }),
    [filters, setFilter, clearFilters, activeCount],
  );

  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters(): FiltersContextValue {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters precisa estar dentro de <FiltersProvider>');
  return ctx;
}
