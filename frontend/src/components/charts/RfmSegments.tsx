import type { RfmSegment } from '../../api/types';
import { formatCompact, formatCurrencyCompact, formatPercent, sentenceCase } from '../../lib/format';
import { Hexagon } from '../layout/Logo';

const DESCRIPTIONS: Record<string, string> = {
  'campeões': 'Compraram mais de uma vez e recentemente',
  'fiéis': 'Compraram mais de uma vez',
  'novos de alto valor': 'Primeira compra recente e de valor alto',
  'novos': 'Primeira compra recente',
  'em risco': 'Gastaram muito, mas não compram há tempo',
  'hibernando': 'Não compram há bastante tempo',
  'precisam de atenção': 'Meio-termo em recência e valor',
};

/** Segmentos que pedem ação ganham o destaque coral (ponto de atenção). */
export const ATTENTION_SEGMENT = 'em risco';

export function RfmSegments({ data }: { data: RfmSegment[] }) {
  const total = data.reduce((s, d) => s + d.customers, 0) || 1;
  return (
    <div className="segments">
      {data.map((d) => {
        const alert = d.segment === ATTENTION_SEGMENT;
        return (
          <div key={d.segment} className={`segment${alert ? ' segment--alert' : ''}`}>
            <span className="segment__name">
              {alert && <Hexagon size={10} color="var(--coral)" title="Ponto de atenção" />}
              {sentenceCase(d.segment)}
            </span>
            <span className="segment__value">{formatCompact(d.customers)}</span>
            <span className="segment__note">
              {formatPercent(d.customers / total)} dos clientes · {formatCurrencyCompact(d.revenue)}
            </span>
            {DESCRIPTIONS[d.segment] && <span className="segment__note">{DESCRIPTIONS[d.segment]}</span>}
          </div>
        );
      })}
    </div>
  );
}

export const RFM_EXPLANATION =
  'RFM agrupa os clientes por recência (quando compraram pela última vez), frequência (quantas vezes compraram) e valor (quanto gastaram).';
