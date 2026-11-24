import type { BarDatum, BarTone } from '../components/charts/BarList';
import type { CategoryValue } from '../api/types';
import { categoryLabel } from './labels';

/**
 * Converte valores por categoria em barras ordenadas. "Outros" vai sempre por
 * último e em cinza neutro; as `highlightTop` maiores recebem o tom de destaque.
 */
export function categoryBars(
  rows: CategoryValue[],
  {
    limit = 10,
    highlightTop = 1,
    includeOthers = true,
  }: { limit?: number; highlightTop?: number; includeOthers?: boolean } = {},
): BarDatum[] {
  const others = rows.find((r) => r.category === 'others');
  const ranked = rows
    .filter((r) => r.category !== 'others')
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);

  const bars: BarDatum[] = ranked.map((r, i) => ({
    key: r.category,
    label: categoryLabel(r.category),
    value: r.value,
    tone: (i < highlightTop ? 'highlight' : 'base') as BarTone,
  }));
  if (others && includeOthers) bars.push({ key: 'others', label: 'Outros', value: others.value, tone: 'muted' });
  return bars;
}

export function average(values: number[]): number {
  return values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
}

export function maxBy<T>(rows: T[], pick: (r: T) => number): T | undefined {
  return rows.reduce<T | undefined>((m, r) => (!m || pick(r) > pick(m) ? r : m), undefined);
}
