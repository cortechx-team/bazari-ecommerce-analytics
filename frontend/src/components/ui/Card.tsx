import type { ReactNode } from 'react';
import { useNearViewport } from '../../hooks/useNearViewport';
import { Hexagon } from '../layout/Logo';

export type AnswerTone = 'petrol' | 'coral' | 'ticket';

const TONE_COLOR: Record<AnswerTone, string> = {
  petrol: 'var(--petrol)',
  coral: 'var(--coral)',
  ticket: 'var(--c-ticket)',
};

interface PanelProps {
  /** Pergunta de negócio que o gráfico responde */
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Resposta à pergunta, marcada pelo hexágono na cor do destaque do gráfico */
  answer?: ReactNode;
  answerTone?: AnswerTone;
  footnote?: ReactNode;
  span?: 4 | 5 | 6 | 7 | 8 | 12;
  bodyHeight?: number;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: boolean;
  children?: ReactNode;
}

export function Panel({
  title,
  subtitle,
  actions,
  answer,
  answerTone = 'petrol',
  footnote,
  span = 6,
  bodyHeight = 280,
  loading,
  refreshing,
  error,
  onRetry,
  empty,
  children,
}: PanelProps) {
  // Gráficos abaixo da dobra só montam quando a rolagem chega perto: a troca de
  // página renderiza só o que aparece, e o resto entra sem travar a navegação.
  const [ref, near] = useNearViewport<HTMLElement>();
  const ready = !loading && !error && !empty;
  return (
    <section ref={ref} className={`panel span-${span}`} aria-busy={loading || refreshing || undefined} data-refreshing={refreshing}>
      <div className="panel__head">
        <div>
          <h3 className="panel__title">{title}</h3>
          {subtitle && <p className="panel__subtitle">{subtitle}</p>}
        </div>
        {actions}
      </div>

      <div className="panel__body" style={{ minHeight: bodyHeight }}>
        {loading ? (
          <div className="skeleton" />
        ) : error ? (
          <div className="state" role="alert">
            <b>Não foi possível carregar este gráfico</b>
            <span>{error}</span>
            {onRetry && (
              <button type="button" onClick={onRetry}>
                Tentar de novo
              </button>
            )}
          </div>
        ) : empty ? (
          <div className="state">
            <b>Sem dados para os filtros selecionados</b>
            <span>Ajuste o período, o estado ou a categoria no topo da página.</span>
          </div>
        ) : near ? (
          children
        ) : null}
      </div>

      {ready && answer && (
        <p className="answer">
          <Hexagon size={11} color={TONE_COLOR[answerTone]} />
          <span>{answer}</span>
        </p>
      )}
      {footnote && <div className="panel__foot">{footnote}</div>}
    </section>
  );
}

export function SectionHead({ title, description }: { title: string; description?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label} className="legend__item">
          <span className="legend__swatch" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
