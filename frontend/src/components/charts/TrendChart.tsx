// Série no tempo em SVG próprio (sem Recharts). Nada é medido no DOM durante a
// renderização: os rótulos têm posição calculada, então trocar um filtro não
// força layout. A linha se desenha na entrada e desliza entre valores ao filtrar.

import { useState } from 'react';
import { useWidth } from '../../hooks/useWidth';
import { C } from './theme';
import { TipBox } from './ChartTooltip';

export interface TrendPoint {
  x: string;
  y: number;
}

interface Props {
  data: TrendPoint[];
  color?: string;
  height?: number;
  seriesLabel: string;
  formatX: (x: string) => string;
  formatXLong?: (x: string) => string;
  formatY: (y: number) => string;
  formatYAxis?: (y: number) => string;
  /** Destaca o ponto máximo (o que responde à pergunta do título) */
  highlightMax?: boolean;
  highlightColor?: string;
}

const M = { top: 30, right: 16, bottom: 26, left: 64 };

/** Ticks "redondos" a partir de zero (0, 5%, 10%... ou 0, 250 mil, 500 mil...). */
export function niceTicks(max: number, target = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const ticks: number[] = [];
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Number(v.toPrecision(12)));
  // Folga para o rótulo do ponto máximo não encostar no topo
  if (ticks[ticks.length - 1] - max < step * 0.15) ticks.push(Number((ticks[ticks.length - 1] + step).toPrecision(12)));
  return ticks;
}

/** Curva monotônica (não passa do valor real entre dois pontos), como d3.curveMonotoneX. */
function monotonePath(pts: [number, number][]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx = pts.slice(1).map((p, i) => p[0] - pts[i][0]);
  const m = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (dx[i] || 1));
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
  }
  t.push(m[n - 2]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${pts[i][0] + h},${pts[i][1] + h * t[i]},${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]},${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

export function TrendChart({
  data,
  color = C.petrol,
  height = 280,
  seriesLabel,
  formatX,
  formatXLong,
  formatY,
  formatYAxis,
  highlightMax = true,
  highlightColor = C.coral,
}: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const w = Math.max(0, width - M.left - M.right);
  const h = height - M.top - M.bottom;
  const peak = data.reduce((best, p, i) => (p.y > data[best].y ? i : best), 0);
  const ticks = niceTicks(data[peak]?.y ?? 0);
  const yMax = ticks[ticks.length - 1] || 1;
  const xAt = (i: number) => M.left + (data.length > 1 ? (i / (data.length - 1)) * w : w / 2);
  const yAt = (v: number) => M.top + h - (v / yMax) * h;
  const pts = data.map((p, i) => [xAt(i), yAt(p.y)] as [number, number]);
  const path = monotonePath(pts);

  // Rótulos do eixo X sem colidir: ~60 px por rótulo, sempre mostrando o último
  const every = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(w / 60))));
  const xTicks = data.map((_, i) => i).filter((i) => i % every === 0 || i === data.length - 1);
  if (xTicks.length > 1 && xTicks[xTicks.length - 1] - xTicks[xTicks.length - 2] < every / 2) xTicks.splice(-2, 1);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - box.left) / (box.width || 1);
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1)))));
  };

  const peakLabel = data[peak] ? `${formatY(data[peak].y)} · ${formatX(data[peak].x)}` : '';
  const peakX = pts[peak]?.[0] ?? 0;
  const anchor = peakX > M.left + w - 60 ? 'end' : peakX < M.left + 60 ? 'start' : 'middle';
  const tipPoint = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="trend" style={{ height }}>
      {width > 0 && data.length > 0 && (
        <svg width={width} height={height} role="img" aria-label={`${seriesLabel} por mês`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + w} y1={yAt(t)} y2={yAt(t)} stroke={C.line} strokeWidth={t === 0 ? 1 : 0.6} />
              <text x={M.left - 10} y={yAt(t)} dy={4} textAnchor="end" className="trend__tick">
                {(formatYAxis ?? formatY)(t)}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text key={i} x={xAt(i)} y={M.top + h + 18} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="trend__tick">
              {formatX(data[i].x)}
            </text>
          ))}

          {hover !== null && (
            <line x1={xAt(hover)} x2={xAt(hover)} y1={M.top} y2={M.top + h} stroke={C.ink2} strokeDasharray="3 3" />
          )}

          {/* key = série: a linha se desenha ao entrar; ao filtrar, o "d" desliza (CSS) */}
          <path key={data.length} className="trend__line" d={path} fill="none" stroke={color} strokeWidth={2} pathLength={1} />

          {highlightMax && data[peak] && (
            <g className="trend__peak">
              <circle cx={pts[peak][0]} cy={pts[peak][1]} r={5} fill={highlightColor} stroke={C.card} strokeWidth={2} />
              <text x={peakX} y={pts[peak][1] - 12} textAnchor={anchor} className="trend__peak-label">
                {peakLabel}
              </text>
            </g>
          )}

          {hover !== null && (
            <circle cx={pts[hover][0]} cy={pts[hover][1]} r={5} fill={color} stroke={C.card} strokeWidth={2} />
          )}

          <rect
            x={M.left}
            y={M.top}
            width={w}
            height={h}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}
      {tipPoint && hover !== null && (
        <div
          className="trend__tip"
          style={{
            left: Math.min(xAt(hover) + 12, Math.max(0, width - 170)),
            top: Math.max(0, pts[hover][1] - 64),
          }}
        >
          <TipBox title={(formatXLong ?? formatX)(tipPoint.x)} rows={[{ label: seriesLabel, value: formatY(tipPoint.y), color }]} />
        </div>
      )}
      <table className="sr-only">
        <caption>{seriesLabel}</caption>
        <tbody>
          {data.map((p) => (
            <tr key={p.x}>
              <th>{(formatXLong ?? formatX)(p.x)}</th>
              <td>{formatY(p.y)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
