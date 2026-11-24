import { useState } from 'react';
import { commercialQuery } from '../api/endpoints';
import { BarList } from '../components/charts/BarList';
import { Heatmap } from '../components/charts/Heatmap';
import { ATTENTION_SEGMENT, RfmSegments, RFM_EXPLANATION } from '../components/charts/RfmSegments';
import { TrendChart } from '../components/charts/TrendChart';
import { C, SEQUENTIAL } from '../components/charts/theme';
import { Panel, SectionHead, type AnswerTone } from '../components/ui/Card';
import { Kpi, KpiRow } from '../components/ui/Kpi';
import { Segmented } from '../components/ui/Segmented';
import { useFilters } from '../context/FiltersContext';
import { useApi } from '../hooks/useApi';
import { categoryBars, maxBy } from '../lib/chartData';
import {
  formatCompact,
  formatCurrency,
  formatCurrencyCompact,
  formatMonthLong,
  formatMonthShort,
  formatNumber,
  formatPercent,
  monthAbbr,
} from '../lib/format';
import { categoryLabel, paymentLabel } from '../lib/labels';
import { comparisonLabel } from '../lib/period';

type Metric = 'revenue' | 'orders' | 'avgTicket';

const MONTHS_LONG = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Mês em que mais categorias atingem o pico de receita. */
function mostCommonPeak(rows: { category: string; month: number; revenue: number }[]) {
  const best = new Map<string, { month: number; revenue: number }>();
  for (const r of rows) {
    const cur = best.get(r.category);
    if (!cur || r.revenue > cur.revenue) best.set(r.category, r);
  }
  const counts = new Map<number, number>();
  for (const { month } of best.values()) counts.set(month, (counts.get(month) ?? 0) + 1);
  let top: { month: number; count: number } | undefined;
  for (const [month, count] of counts) if (!top || count > top.count) top = { month, count };
  return top;
}

const METRICS: Record<
  Metric,
  {
    tab: string;
    title: string;
    label: string;
    color: string;
    tone: AnswerTone;
    fmt: (v: number) => string;
    axis: (v: number) => string;
  }
> = {
  revenue: {
    tab: 'Receita',
    title: 'Em quais meses vendemos mais?',
    label: 'Receita',
    color: C.petrol,
    tone: 'petrol',
    fmt: formatCurrencyCompact,
    axis: (v) => formatCompact(v),
  },
  orders: {
    tab: 'Pedidos',
    title: 'Em quais meses recebemos mais pedidos?',
    label: 'Pedidos',
    color: C.petrol,
    tone: 'petrol',
    fmt: (v) => formatNumber(v),
    axis: (v) => formatCompact(v),
  },
  avgTicket: {
    tab: 'Ticket médio',
    title: 'Qual o ticket médio por mês?',
    label: 'Ticket médio',
    color: C.ticket,
    tone: 'ticket',
    fmt: (v) => formatCurrency(v),
    axis: (v) => formatCurrency(v, 0),
  },
};

export function Commercial() {
  const { filters } = useFilters();
  const { data, loading, refreshing, error, reload } = useApi(commercialQuery(filters));
  const state = { loading, refreshing, error, onRetry: reload };
  const [metric, setMetric] = useState<Metric>('revenue');

  const k = data?.kpis;
  const prev = data?.previous;
  const against = comparisonLabel(filters.period);
  const m = METRICS[metric];
  const peak = data ? maxBy(data.monthly, (p) => p[metric]) : undefined;

  const payments = data ? [...data.payments].sort((a, b) => b.orders - a.orders) : [];
  const paymentsTotal = payments.reduce((s, p) => s + p.orders, 0) || 1;
  const buckets = data?.repurchase.ordersPerCustomer ?? [];
  const customersTotal = buckets.reduce((s, b) => s + b.customers, 0) || 1;
  const repurchaseByCategory = data
    ? [...data.repurchase.byCategory]
        .filter((c) => (filters.category ? true : c.customers >= 30))
        .sort((a, b) => b.rate - a.rate)
        .slice(0, 8)
    : [];

  const categories = data ? categoryBars(data.revenueByCategory, { limit: 10, highlightTop: 3, includeOthers: false }) : [];
  const revenueTotal = data?.revenueByCategory.reduce((s, r) => s + r.value, 0) || 1;
  const top3Share = categories
    .filter((c) => c.tone === 'highlight')
    .reduce((s, c) => s + c.value, 0) / revenueTotal;

  const topSeasonCategories = (() => {
    if (!data) return [];
    const totals = new Map<string, number>();
    for (const r of data.seasonality.rows) {
      totals.set(r.category, (totals.get(r.category) ?? 0) + r.revenue);
    }
    return Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([cat]) => cat);
  })();
  const topSeasonSet = new Set(topSeasonCategories);
  const seasonRows = topSeasonCategories;
  const seasonRowsData = data
    ? data.seasonality.rows.filter((r) => topSeasonSet.has(r.category))
    : [];
  const seasonPeak = data ? mostCommonPeak(seasonRowsData) : undefined;
  const seasonMonths = data
    ? Array.from(new Set(seasonRowsData.map((r) => r.month))).sort((a, b) => a - b)
    : [];
  const seasonNote =
    filters.period === '2018'
      ? '2018 vai só até agosto no dataset'
      : filters.period === '2017'
        ? undefined
        : '2017 é o último ano completo do dataset';
  const atRisk = data?.rfmSegments.find((s) => s.segment === ATTENTION_SEGMENT);

  return (
    <div className="grid">
      <KpiRow count={5}>
        <Kpi
          label="Receita"
          value={k?.revenue ?? null}
          format="currencyCompact"
          delta={{ previous: prev?.revenue, better: 'up', against }}
          note="Pedidos válidos, sem frete"
          loading={loading}
        />
        <Kpi
          label="Pedidos"
          value={k?.orders ?? null}
          format="compact"
          delta={{ previous: prev?.orders, better: 'up', against }}
          note={k ? `De ${formatCompact(k.sellers)} vendedores` : undefined}
          loading={loading}
        />
        <Kpi
          label="Ticket médio"
          value={k?.avgTicket ?? null}
          format="currency"
          delta={{ previous: prev?.avgTicket, better: 'up', against }}
          note={k ? `${formatNumber(k.avgInstallments, 1)} parcelas em média` : undefined}
          loading={loading}
        />
        <Kpi
          label="Clientes"
          value={k?.customers ?? null}
          format="compact"
          delta={{ previous: prev?.customers, better: 'up', against }}
          note="Pessoas únicas (customer_unique_id)"
          loading={loading}
        />
        <Kpi
          label="Taxa de recompra"
          value={k?.repurchaseRate ?? null}
          format="percent"
          delta={{ previous: prev?.repurchaseRate, better: 'up', mode: 'points', against }}
          note="Clientes com mais de um pedido"
          loading={loading}
        />
      </KpiRow>

      <Panel
        span={12}
        title={m.title}
        subtitle={`${m.label} por mês da compra`}
        actions={
          <Segmented
            tone="quiet"
            label="Métrica do gráfico"
            value={metric}
            onChange={setMetric}
            options={(Object.keys(METRICS) as Metric[]).map((key) => ({ value: key, label: METRICS[key].tab }))}
          />
        }
        answerTone={m.tone}
        answer={
          peak && (
            <>
              Pico em <strong>{formatMonthLong(peak.month)}</strong>: <strong>{m.fmt(peak[metric])}</strong>.
            </>
          )
        }
        empty={data?.monthly.length === 0}
        {...state}
      >
        {data && (
          <TrendChart
            data={data.monthly.map((p) => ({ x: p.month, y: p[metric] }))}
            color={m.color}
            highlightColor={m.color}
            seriesLabel={m.label}
            formatX={formatMonthShort}
            formatXLong={formatMonthLong}
            formatY={m.fmt}
            formatYAxis={m.axis}
            height={300}
          />
        )}
      </Panel>

      <SectionHead title="O que vende" description="Categorias, sazonalidade e forma de pagamento" />

      <Panel
        span={7}
        title="Quais categorias geram mais receita?"
        subtitle="10 categorias com maior receita"
        answer={
          categories.length > 0 && (
            <>
              As 3 maiores somam <strong>{formatPercent(top3Share)}</strong> da receita.
            </>
          )
        }
        footnote="No Looker este gráfico se chamava “Lucro por categoria”. O dataset não tem custo dos produtos, então a medida é receita."
        empty={data?.revenueByCategory.length === 0}
        {...state}
      >
        {data && (
          <BarList
            data={categories}
            seriesLabel="Receita"
            format={formatCurrencyCompact}
            color={SEQUENTIAL[2]}
            highlightColor={C.petrol}
            labelWidth={170}
          />
        )}
      </Panel>

      <Panel
        span={5}
        title="Como os clientes pagam seus pedidos?"
        subtitle="Participação no total de pedidos"
        answer={
          payments[0] && k && (
            <>
              <strong>{paymentLabel(payments[0].type)}</strong> em{' '}
              <strong>{formatPercent(payments[0].orders / paymentsTotal)}</strong> dos pedidos, parcelado em{' '}
              {formatNumber(k.avgInstallments, 1)} vezes em média.
            </>
          )
        }
        {...state}
      >
        {data && (
          <BarList
            data={payments.map((p, i) => ({
              key: p.type,
              label: paymentLabel(p.type),
              value: p.orders / paymentsTotal,
              tone: i === 0 ? 'highlight' : 'base',
              extra: [
                { label: 'Pedidos', value: formatNumber(p.orders) },
                { label: 'Receita', value: formatCurrencyCompact(p.revenue) },
              ],
            }))}
            seriesLabel="Pedidos"
            format={(v) => formatPercent(v)}
            color={SEQUENTIAL[2]}
            highlightColor={C.petrol}
            rowHeight={44}
            labelWidth={130}
          />
        )}
      </Panel>

      <Panel
        span={12}
        title={`Em quais meses de ${data?.seasonality.year ?? 2017} cada categoria vende mais?`}
        subtitle={`Receita por categoria e mês, nas 8 categorias com maior receita no ano${seasonNote ? ` · ${seasonNote}` : ''}`}
        answer={
          seasonPeak && (
            <>
              <strong>
                {seasonPeak.count} de {seasonRows.length}
              </strong>{' '}
              categorias têm o pico de receita em <strong>{MONTHS_LONG[seasonPeak.month - 1]}</strong>.
            </>
          )
        }
        bodyHeight={300}
        empty={data?.seasonality.rows.length === 0}
        {...state}
      >
        {data && (
          <Heatmap
            rows={seasonRows}
            cols={seasonMonths}
            cells={seasonRowsData.map((r) => ({ row: r.category, col: r.month, value: r.revenue }))}
            rowLabel={categoryLabel}
            colLabel={monthAbbr}
            format={formatCurrencyCompact}
          />
        )}
      </Panel>

      <SectionHead title="Recompra e clientes" description="Quem volta a comprar e em quais grupos agir" />

      <Panel
        span={4}
        title="Quantos pedidos cada cliente faz?"
        subtitle="Clientes por quantidade de pedidos entregues"
        answerTone="coral"
        answer={
          buckets[0] && (
            <>
              <strong>{formatPercent(buckets[0].customers / customersTotal)}</strong> dos clientes compraram uma
              única vez.
            </>
          )
        }
        bodyHeight={200}
        {...state}
      >
        {data && (
          <BarList
            data={buckets.map((b, i) => ({
              key: b.bucket,
              label: b.bucket,
              value: b.customers / customersTotal,
              tone: i === 0 ? 'highlight' : 'base',
              extra: [{ label: 'Clientes', value: formatNumber(b.customers) }],
            }))}
            seriesLabel="Clientes"
            format={(v) => formatPercent(v)}
            rowHeight={44}
            labelWidth={90}
          />
        )}
      </Panel>

      <Panel
        span={8}
        title="Em quais categorias os clientes mais voltam a comprar?"
        subtitle={
          filters.category
            ? 'Taxa de recompra na categoria selecionada'
            : 'Top 8 categorias com maior taxa de recompra (mínimo de 30 clientes)'
        }
        answer={
          repurchaseByCategory[0] && k && (
            <>
              <strong>{categoryLabel(repurchaseByCategory[0].category)}</strong> tem a maior recompra:{' '}
              <strong>{formatPercent(repurchaseByCategory[0].rate)}</strong>, contra {formatPercent(k.repurchaseRate)}{' '}
              no geral.
            </>
          )
        }
        bodyHeight={200}
        {...state}
      >
        {data && k && (
          <BarList
            data={repurchaseByCategory.map((c, i) => ({
              key: c.category,
              label: categoryLabel(c.category),
              value: c.rate,
              tone: i < 3 ? 'highlight' : 'base',
              extra: [{ label: 'Clientes', value: formatNumber(c.customers) }],
            }))}
            seriesLabel="Taxa de recompra"
            format={(v) => formatPercent(v)}
            color={SEQUENTIAL[2]}
            highlightColor={C.petrol}
            reference={{ value: k.repurchaseRate, label: `geral ${formatPercent(k.repurchaseRate)}` }}
            rowHeight={26}
            labelWidth={170}
          />
        )}
      </Panel>

      <Panel
        span={12}
        title="Em quais grupos de clientes devemos agir?"
        subtitle={RFM_EXPLANATION}
        bodyHeight={120}
        answerTone="coral"
        answer={
          atRisk && (
            <>
              <strong>{formatCompact(atRisk.customers)} clientes em risco</strong> já geraram{' '}
              <strong>{formatCurrencyCompact(atRisk.revenue)}</strong>: são o grupo que mais vale reativar.
            </>
          )
        }
        {...state}
      >
        {data && <RfmSegments data={data.rfmSegments} />}
      </Panel>
    </div>
  );
}
