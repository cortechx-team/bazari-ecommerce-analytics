// KPI com número animado (NumberFlow, via prompt do 21st.dev): ao trocar um
// filtro os dígitos rolam do valor anterior para o novo, já formatados em pt-BR.

import NumberFlow, { NumberFlowGroup, type Format } from '@number-flow/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { formatNumber } from '../../lib/format';

export type KpiFormat = 'currencyCompact' | 'currency' | 'compact' | 'integer' | 'percent' | 'decimal';

const FORMATS: Record<KpiFormat, Format> = {
  currencyCompact: { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 },
  currency: { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 },
  compact: { notation: 'compact', maximumFractionDigits: 1 },
  integer: { maximumFractionDigits: 0 },
  percent: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 },
  decimal: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
};

interface DeltaSpec {
  previous: number | null | undefined;
  /** Para que lado a variação é boa */
  better: 'up' | 'down';
  /** relative = variação %, points = diferença em pontos percentuais (para taxas) */
  mode?: 'relative' | 'points';
  against: string;
}

interface KpiProps {
  label: string;
  value: number | null;
  format: KpiFormat;
  suffix?: string;
  delta?: DeltaSpec;
  note?: ReactNode;
  loading?: boolean;
}

function Delta({ value, previous, better, mode = 'relative', against }: DeltaSpec & { value: number }) {
  if (previous == null || previous === 0) return null;
  const diff = mode === 'points' ? (value - previous) * 100 : ((value - previous) / previous) * 100;
  const flat = Math.abs(diff) < 0.05;
  const good = !flat && (better === 'up' ? diff > 0 : diff < 0);
  const Icon = flat ? ArrowRight : diff > 0 ? ArrowUpRight : ArrowDownRight;
  const tone = flat ? 'flat' : good ? 'better' : 'worse';
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
  const text = `${sign}${formatNumber(Math.abs(diff), 1)}${mode === 'points' ? ' p.p.' : '%'}`;
  return (
    <span className={`delta delta--${tone}`}>
      <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
      {text}
      <span className="sr-only">{flat ? ' (estável)' : good ? ' (melhorou)' : ' (piorou)'}</span>
      <span style={{ fontWeight: 400, color: 'var(--ink-2)', marginLeft: 4 }}>{against}</span>
    </span>
  );
}

/**
 * O NumberFlow mede os dígitos para animar. Se ele atualizar no mesmo commit
 * que redesenha a página inteira, cada medição força um layout completo
 * (~100 ms de travada ao trocar filtro). Adiando o valor para depois da pintura,
 * o layout já está pronto e a medição sai de graça.
 */
function useAfterPaint<T>(value: T): T {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setShown(value));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [value]);
  return shown;
}

export function Kpi({ label, value: target, format, suffix, delta, note, loading }: KpiProps) {
  const value = useAfterPaint(target);
  return (
    <div className="kpi">
      <span className="kpi__label">{label}</span>
      {loading || value === null ? (
        <span className="skeleton skeleton--inline" aria-label="Carregando" />
      ) : (
        <span className="kpi__value">
          <NumberFlow value={value} locales="pt-BR" format={FORMATS[format]} suffix={suffix} willChange />
        </span>
      )}
      <span className="kpi__meta">
        {!loading && value !== null && delta && delta.previous != null ? <Delta value={value} {...delta} /> : note}
      </span>
    </div>
  );
}

export function KpiRow({ count, children }: { count: number; children: ReactNode }) {
  return (
    // NumberFlowGroup agrupa as medições dos 5 números: todos leem antes de qualquer
    // um escrever, então a troca de filtro custa um layout só (sem layout thrashing)
    <NumberFlowGroup>
      <div className="kpis" style={{ '--kpi-count': count } as CSSProperties}>
        {children}
      </div>
    </NumberFlowGroup>
  );
}
