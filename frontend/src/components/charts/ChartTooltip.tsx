import type { ReactNode } from 'react';

export interface TipRow {
  label: string;
  value: string;
  color?: string;
}

export function TipBox({ title, rows }: { title: ReactNode; rows: TipRow[] }) {
  return (
    <div className="tip">
      <div className="tip__title">{title}</div>
      {rows.map((r) => (
        <div className="tip__row" key={r.label}>
          <span className="tip__key">
            {r.color && <span className="legend__swatch" style={{ background: r.color }} />}
            {r.label}
          </span>
          <b>{r.value}</b>
        </div>
      ))}
    </div>
  );
}
