// Barras horizontais em HTML/CSS puro (sem Recharts): montar 27 linhas não
// custa nada, e ao trocar um filtro cada barra desliza do valor antigo para o
// novo com uma transição de transform, sem redesenhar o gráfico.

import { useState, type CSSProperties } from 'react';
import { C } from './theme';
import { TipBox, type TipRow } from './ChartTooltip';
import { useWidth } from '../../hooks/useWidth';

export type BarTone = 'base' | 'highlight' | 'muted';

export interface BarDatum {
  key: string;
  label: string;
  /** Rótulo curto usado quando a largura não comporta o completo (ex.: a UF) */
  shortLabel?: string;
  value: number;
  tone?: BarTone;
  /** Linhas extras no tooltip */
  extra?: TipRow[];
}

interface Props {
  data: BarDatum[];
  seriesLabel: string;
  format: (v: number) => string;
  /** Cor das barras normais */
  color?: string;
  /** Cor do destaque (coral por padrão) */
  highlightColor?: string;
  reference?: { value: number; label: string };
  rowHeight?: number;
  labelWidth?: number;
}

/** Espaço reservado à direita para o valor escrito na ponta da barra. */
const VALUE_GUTTER = 84;

/**
 * Barras horizontais ordenadas (comparação entre categorias).
 * O eixo começa em zero; os valores ficam na ponta da barra, sem grade.
 */
export function BarList({
  data,
  seriesLabel,
  format,
  color = C.petrol,
  highlightColor = C.coral,
  reference,
  rowHeight = 28,
  labelWidth = 150,
}: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  // Em telas estreitas o rótulo não passa de ~46% da largura, para sobrar espaço às barras
  const yWidth = width ? Math.min(labelWidth, Math.round(width * 0.46)) : labelWidth;
  const narrow = yWidth < labelWidth && data.some((d) => d.shortLabel);
  const labelCol = narrow ? 40 : yWidth;

  const max = Math.max(0, ...data.map((d) => d.value), reference?.value ?? 0) || 1;
  const toneColor = (tone?: BarTone) =>
    tone === 'highlight' ? highlightColor : tone === 'muted' ? C.neutral : color;
  const barH = Math.min(20, Math.max(8, rowHeight - 8));

  const style = {
    '--bl-label': `${labelCol}px`,
    '--bl-row': `${rowHeight}px`,
    '--bl-bar': `${barH}px`,
    '--bl-gutter': `${VALUE_GUTTER}px`,
  } as CSSProperties;

  const tip = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className={`barlist${reference ? ' barlist--ref' : ''}`} style={style} onMouseLeave={() => setHover(null)}>
      {reference && (
        <div className="barlist__refzone" aria-hidden="true">
          <div className="barlist__ref" style={{ '--x': reference.value / max } as CSSProperties}>
            <span>{reference.label}</span>
          </div>
        </div>
      )}
      <ul className="barlist__rows" aria-label={seriesLabel}>
        {data.map((d, i) => (
          <li
            key={d.key}
            className="barlist__row"
            data-active={hover === i || undefined}
            onPointerMove={() => hover !== i && setHover(i)}
          >
            <span className="barlist__label" title={d.label}>
              {narrow && d.shortLabel ? d.shortLabel : d.label}
            </span>
            <span className="barlist__track">
              <span
                className="barlist__bar"
                style={{ '--w': d.value / max, background: toneColor(d.tone) } as CSSProperties}
              />
              <span className="barlist__lane">
                <span className="barlist__mover" style={{ '--w': d.value / max } as CSSProperties}>
                  <span className="barlist__value">{format(d.value)}</span>
                </span>
              </span>
            </span>
            <span className="sr-only">
              {d.label}: {format(d.value)}
            </span>
          </li>
        ))}
      </ul>
      {tip && hover !== null && (
        <div className="barlist__tip" style={{ top: (reference ? 18 : 0) + (hover + 1) * rowHeight + 4 }}>
          <TipBox
            title={tip.label}
            rows={[{ label: seriesLabel, value: format(tip.value), color: toneColor(tip.tone) }, ...(tip.extra ?? [])]}
          />
        </div>
      )}
    </div>
  );
}
