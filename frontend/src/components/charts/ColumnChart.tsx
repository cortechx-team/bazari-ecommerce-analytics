// Colunas verticais em SVG próprio (sem Recharts): posições calculadas, nenhuma
// medição no DOM durante a renderização. As colunas crescem da base (transform,
// roda no compositor) e deslizam entre valores ao trocar o filtro.

import { useState, type CSSProperties } from 'react';
import { useWidth } from '../../hooks/useWidth';
import { C } from './theme';
import { TipBox, type TipRow } from './ChartTooltip';
import { niceTicks } from './TrendChart';

export interface Series {
  key: string;
  label: string;
  color: string;
}

interface Props<T extends Record<string, unknown>> {
  data: T[];
  xKey: keyof T & string;
  series: Series[];
  format: (v: number) => string;
  formatAxis?: (v: number) => string;
  formatX?: (x: string) => string;
  height?: number;
  /** Para uma série: colunas a destacar */
  highlight?: (row: T) => boolean;
  highlightColor?: string;
  showLabels?: boolean;
  extraTip?: (row: T) => TipRow[];
}

const M = { top: 24, right: 8, bottom: 26, left: 48 };

/** Colunas verticais (uma ou mais séries lado a lado). Eixo Y começa em zero. */
export function ColumnChart<T extends Record<string, unknown>>({
  data,
  xKey,
  series,
  format,
  formatAxis,
  formatX,
  height = 280,
  highlight,
  highlightColor = C.coral,
  showLabels = false,
  extraTip,
}: Props<T>) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const w = Math.max(0, width - M.left - M.right);
  const h = height - M.top - M.bottom;
  const max = Math.max(0, ...data.flatMap((r) => series.map((s) => Number(r[s.key]) || 0)));
  const ticks = niceTicks(max);
  const yMax = ticks[ticks.length - 1] || 1;
  const yAt = (v: number) => M.top + h - (v / yMax) * h;

  const band = data.length ? w / data.length : 0;
  const groupW = Math.min(band * 0.7, 44 * series.length);
  const colW = series.length ? (groupW - 2 * (series.length - 1)) / series.length : 0;
  const colorOf = (row: T, s: Series) => (series.length === 1 && highlight?.(row) ? highlightColor : s.color);
  const labelX = (row: T) => {
    const x = String(row[xKey]);
    return formatX ? formatX(x) : x;
  };

  return (
    <div ref={ref} className="trend" style={{ height }} onPointerLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={series.map((s) => s.label).join(', ')}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + w} y1={yAt(t)} y2={yAt(t)} stroke={C.line} strokeWidth={t === 0 ? 1 : 0.6} />
              <text x={M.left - 8} y={yAt(t)} dy={4} textAnchor="end" className="trend__tick">
                {(formatAxis ?? format)(t)}
              </text>
            </g>
          ))}
          {data.map((row, i) => {
            const gx = M.left + band * i + (band - groupW) / 2;
            return (
              <g key={i} onPointerEnter={() => setHover(i)}>
                <rect x={M.left + band * i} y={M.top} width={band} height={h} fill={hover === i ? C.page : 'transparent'} />
                {series.map((s, si) => {
                  const v = Number(row[s.key]) || 0;
                  const x = gx + si * (colW + 2);
                  const top = yAt(v);
                  return (
                    <g key={s.key}>
                      <rect
                        className="col__bar"
                        x={x}
                        y={M.top}
                        width={colW}
                        height={h}
                        rx={4}
                        fill={colorOf(row, s)}
                        style={{ '--s': (M.top + h - top) / (h || 1) } as CSSProperties}
                      />
                      {showLabels && (
                        <text x={x + colW / 2} y={top - 6} textAnchor="middle" className="trend__tick col__label">
                          {format(v)}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={M.left + band * i + band / 2} y={M.top + h + 18} textAnchor="middle" className="trend__tick">
                  {labelX(row)}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && data[hover] && (
        <div className="trend__tip" style={{ left: Math.min(M.left + band * hover + band, Math.max(0, width - 170)), top: 8 }}>
          <TipBox
            title={labelX(data[hover])}
            rows={[
              ...series.map((s) => ({ label: s.label, value: format(Number(data[hover][s.key]) || 0), color: colorOf(data[hover], s) })),
              ...(extraTip?.(data[hover]) ?? []),
            ]}
          />
        </div>
      )}
    </div>
  );
}
