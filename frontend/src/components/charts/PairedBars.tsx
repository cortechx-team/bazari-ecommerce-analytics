// Barras horizontais pareadas em HTML/CSS (mesmo motor leve do BarList).

import { useState, type CSSProperties } from 'react';
import { C } from './theme';
import { TipBox } from './ChartTooltip';
import type { Series } from './ColumnChart';

export interface PairedRow {
  key: string;
  label: string;
  /** "Outros" e similares: cinza neutro, sempre por último */
  muted?: boolean;
  [series: string]: string | number | boolean | undefined;
}

interface Props {
  data: PairedRow[];
  series: [Series, Series];
  format: (v: number) => string;
  labelWidth?: number;
}

const ROW = 42;

/** Barras horizontais pareadas (duas medidas por categoria), eixo a partir de zero. */
export function PairedBars({ data, series, format, labelWidth = 70 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.flatMap((r) => series.map((s) => Number(r[s.key]) || 0)));
  const colorOf = (row: PairedRow, i: number) => (row.muted ? (i === 0 ? C.neutral : C.line) : series[i].color);
  const tip = hover !== null ? data[hover] : null;

  return (
    <div
      className="barlist barlist--paired"
      style={{ '--bl-label': `${labelWidth}px`, '--bl-row': `${ROW}px`, '--bl-bar': '12px', '--bl-gutter': '72px' } as CSSProperties}
      onMouseLeave={() => setHover(null)}
    >
      <ul className="barlist__rows" aria-label={series.map((s) => s.label).join(' e ')}>
        {data.map((row, ri) => (
          <li key={row.key} className="barlist__row" data-active={hover === ri || undefined} onPointerMove={() => hover !== ri && setHover(ri)}>
            <span className="barlist__label">{row.label}</span>
            <span className="barlist__pair">
              {series.map((s, i) => {
                const v = Number(row[s.key]) || 0;
                return (
                  <span key={s.key} className="barlist__track">
                    <span className="barlist__bar" style={{ '--w': v / max, background: colorOf(row, i) } as CSSProperties} />
                    <span className="barlist__lane">
                      <span className="barlist__mover" style={{ '--w': v / max } as CSSProperties}>
                        <span className="barlist__value">{format(v)}</span>
                      </span>
                    </span>
                  </span>
                );
              })}
            </span>
            <span className="sr-only">
              {row.label}: {series.map((s) => `${s.label} ${format(Number(row[s.key]) || 0)}`).join(', ')}
            </span>
          </li>
        ))}
      </ul>
      {tip && hover !== null && (
        <div className="barlist__tip" style={{ top: (hover + 1) * ROW + 4 }}>
          <TipBox
            title={tip.label}
            rows={series.map((s, i) => ({
              label: s.label,
              value: format(Number(tip[s.key]) || 0),
              color: colorOf(tip, i),
            }))}
          />
        </div>
      )}
    </div>
  );
}
