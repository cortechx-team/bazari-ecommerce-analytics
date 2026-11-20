import type { PeriodPreset } from '../api/types';

/** Texto da comparação mostrada ao lado da variação dos KPIs. */
export function comparisonLabel(period: PeriodPreset): string {
  switch (period) {
    case '2018':
      return 'vs 2017';
    case '2017':
      return 'vs 2016';
    case 'last-12m':
      return 'vs 12 meses anteriores';
    default:
      return '';
  }
}
