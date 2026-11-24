import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { prefetch } from '../../api/cache';
import { PAGE_QUERIES } from '../../api/endpoints';
import type { FilterOptions, PeriodPreset } from '../../api/types';
import { useFilters } from '../../context/FiltersContext';
import { categoryLabel, stateLabel } from '../../lib/labels';
import { Segmented } from '../ui/Segmented';
import { Hexagon } from './Logo';

const PERIOD_OPTIONS: { value: PeriodPreset; label: string; title?: string }[] = [
  { value: 'all', label: 'Tudo' },
  { value: '2016', label: '2016' },
  { value: '2017', label: '2017' },
  { value: '2018', label: '2018' },
  { value: 'last-12m', label: '12 meses', title: 'Últimos 12 meses do dataset (set/17 a ago/18)' },
];

interface Props {
  title: string;
  description: string;
  options: FilterOptions | null;
}

export function PageHead({ title, description, options }: Props) {
  const { filters, setFilter, clearFilters, activeCount } = useFilters();
  const { pathname } = useLocation();
  const pageQuery = Object.entries(PAGE_QUERIES).find(([path]) => pathname.startsWith(path))?.[1];
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  // Borda inferior só aparece quando o cabeçalho está grudado sobre o conteúdo.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const categories = [...(options?.categories ?? [])].sort((a, b) =>
    categoryLabel(a).localeCompare(categoryLabel(b), 'pt-BR'),
  );

  return (
    <>
      <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} />
      <header className="page-head" data-stuck={stuck}>
        <div className="container page-head__inner">
          <div className="page-head__title">
            <h1>
              <Hexagon size={14} />
              {title}
            </h1>
            <p>{description}</p>
          </div>

          <div className="filters" role="group" aria-label="Filtros globais">
            <Segmented
              label="Período"
              value={filters.period}
              options={PERIOD_OPTIONS}
              onChange={(v) => setFilter('period', v)}
              onPreview={(v) => pageQuery && prefetch(pageQuery({ ...filters, period: v }))}
            />
            <label className="sr-only" htmlFor="f-state">
              Estado
            </label>
            <select
              id="f-state"
              className="select"
              value={filters.state ?? ''}
              data-active={!!filters.state}
              onChange={(e) => setFilter('state', e.target.value || null)}
              disabled={!options}
            >
              <option value="">Todos os estados</option>
              {(options?.states ?? []).map((uf) => (
                <option key={uf} value={uf}>
                  {uf} · {stateLabel(uf)}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="f-category">
              Categoria
            </label>
            <select
              id="f-category"
              className="select"
              value={filters.category ?? ''}
              data-active={!!filters.category}
              onChange={(e) => setFilter('category', e.target.value || null)}
              disabled={!options}
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
            {activeCount > 0 && (
              <button type="button" className="filters__clear" onClick={clearFilters}>
                <X size={14} aria-hidden="true" />
                Limpar ({activeCount})
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
