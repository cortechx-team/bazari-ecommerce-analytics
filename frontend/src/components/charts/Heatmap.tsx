import { useState } from 'react';
import { SEQUENTIAL, scaleColor } from './theme';

interface Cell {
  row: string;
  col: number;
  value: number;
}

interface Props {
  rows: string[];
  cols: number[];
  cells: Cell[];
  rowLabel: (r: string) => string;
  colLabel: (c: number) => string;
  format: (v: number) => string;
  /** Marca o maior valor de cada linha (responde "em qual mês cada categoria vende mais?") */
  markRowPeak?: boolean;
}

/** Mapa de calor em escala sequencial de petróleo (menor -> maior). */
export function Heatmap({ rows, cols, cells, rowLabel, colLabel, format, markRowPeak = true }: Props) {
  const [hover, setHover] = useState<Cell | null>(null);
  const values = cells.map((c) => c.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const lookup = new Map(cells.map((c) => [`${c.row}|${c.col}`, c]));

  const peaks = new Map<string, number>();
  if (markRowPeak) {
    for (const r of rows) {
      let best: Cell | undefined;
      for (const c of cols) {
        const cell = lookup.get(`${r}|${c}`);
        if (cell && (!best || cell.value > best.value)) best = cell;
      }
      if (best) peaks.set(r, best.col);
    }
  }

  return (
    <div>
      <div
        className="heatmap"
        style={{ gridTemplateColumns: `minmax(110px, 170px) repeat(${cols.length}, minmax(22px, 1fr))` }}
        onMouseLeave={() => setHover(null)}
      >
        <span />
        {cols.map((c) => (
          <span key={c} className="heatmap__collabel">
            {colLabel(c)}
          </span>
        ))}
        {rows.map((r) => (
          <Row
            key={r}
            r={r}
            cols={cols}
            lookup={lookup}
            min={min}
            max={max}
            peak={peaks.get(r)}
            rowLabel={rowLabel}
            colLabel={colLabel}
            format={format}
            onHover={setHover}
          />
        ))}
      </div>

      <div className="heatmap__scale">
        <span>{format(min)}</span>
        <span className="heatmap__ramp" aria-hidden="true">
          {SEQUENTIAL.map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
        </span>
        <span>{format(max)}</span>
        <span style={{ marginLeft: 'auto' }} aria-live="polite">
          {hover
            ? `${rowLabel(hover.row)} · ${colLabel(hover.col)}: ${format(hover.value)}`
            : 'Contorno = mês de maior receita da categoria'}
        </span>
      </div>
    </div>
  );
}

function Row({
  r,
  cols,
  lookup,
  min,
  max,
  peak,
  rowLabel,
  colLabel,
  format,
  onHover,
}: {
  r: string;
  cols: number[];
  lookup: Map<string, Cell>;
  min: number;
  max: number;
  peak?: number;
  rowLabel: (r: string) => string;
  colLabel: (c: number) => string;
  format: (v: number) => string;
  onHover: (c: Cell) => void;
}) {
  return (
    <>
      <span className="heatmap__rowlabel" title={rowLabel(r)}>
        {rowLabel(r)}
      </span>
      {cols.map((c) => {
        const cell = lookup.get(`${r}|${c}`);
        const t = cell && max > min ? (cell.value - min) / (max - min) : 0;
        return (
          <span
            key={c}
            className={`heatmap__cell${peak === c ? ' heatmap__cell--peak' : ''}`}
            style={{ background: cell ? scaleColor(SEQUENTIAL, t) : 'transparent' }}
            title={cell ? `${rowLabel(r)} · ${colLabel(c)}: ${format(cell.value)}` : undefined}
            onMouseEnter={() => cell && onHover(cell)}
          />
        );
      })}
    </>
  );
}
