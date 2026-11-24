import { useState } from 'react';
import { overviewQuery } from '../api/endpoints';
import { BarList } from '../components/charts/BarList';
import { ATTENTION_SEGMENT, RfmSegments, RFM_EXPLANATION } from '../components/charts/RfmSegments';
import { TrendChart } from '../components/charts/TrendChart';
import { C, SEQUENTIAL } from '../components/charts/theme';
import { Panel } from '../components/ui/Card';
import { Kpi, KpiRow } from '../components/ui/Kpi';
import { Segmented } from '../components/ui/Segmented';
import { useFilters } from '../context/FiltersContext';
import { useApi } from '../hooks/useApi';
import { categoryBars, maxBy } from '../lib/chartData';
import {
  formatCompact,
  formatCurrencyCompact,
  formatMonthLong,
  formatMonthShort,
  formatNumber,
  formatPercent,
} from '../lib/format';
import { stateLabel } from '../lib/labels';
import { comparisonLabel } from '../lib/period';

type Metric = 'revenue' | 'orders';

export function Overview() {
  const { filters } = useFilters();
  const { data, loading, refreshing, error, reload } = useApi(overviewQuery(filters));
  const state = { loading, refreshing, error, onRetry: reload };
  const [metric, setMetric] = useState<Metric>('revenue');

  const k = data?.kpis;
  const prev = data?.previous;
  const against = comparisonLabel(filters.period);
  const peak = data ? maxBy(data.monthly, (m) => m[metric]) : undefined;
  const worstMonth = data ? maxBy(data.monthlyDelay, (m) => m.delayRate) : undefined;

  const delayStates = data ? [...data.delayByState].sort((a, b) => b.delayRate - a.delayRate).slice(0, 8) : [];
  const avgDelay = k?.delayRate ?? 0;
  const topCategory = data ? categoryBars(data.revenueByCategory, { limit: 1, includeOthers: false })[0] : undefined;
  const totalRevenue = data?.revenueByCategory.reduce((s, r) => s + r.value, 0) ?? 0;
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
          note="Sem cancelados e indisponíveis"
          loading={loading}
        />
        <Kpi
          label="Ticket médio"
          value={k?.avgTicket ?? null}
          format="currency"
          delta={{ previous: prev?.avgTicket, better: 'up', against }}
          note="Receita por pedido"
          loading={loading}
        />
        <Kpi
          label="Taxa de atraso"
          value={k?.delayRate ?? null}
          format="percent"
          delta={{ previous: prev?.delayRate, better: 'down', mode: 'points', against }}
          note="Entregues após a data estimada"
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
        span={7}
        title={metric === 'revenue' ? 'Em quais meses vendemos mais?' : 'Em quais meses recebemos mais pedidos?'}
        subtitle="Por mês da compra"
        actions={
          <Segmented
            tone="quiet"
            label="Métrica do gráfico"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'revenue', label: 'Receita' },
              { value: 'orders', label: 'Pedidos' },
            ]}
          />
        }
        answer={
          peak && (
            <>
              Pico em <strong>{formatMonthLong(peak.month)}</strong>, com{' '}
              <strong>{metric === 'revenue' ? formatCurrencyCompact(peak.revenue) : `${formatNumber(peak.orders)} pedidos`}</strong>.
            </>
          )
        }
        empty={data?.monthly.length === 0}
        {...state}
      >
        {data && (
          <TrendChart
            data={data.monthly.map((m) => ({ x: m.month, y: m[metric] }))}
            seriesLabel={metric === 'revenue' ? 'Receita' : 'Pedidos'}
            formatX={formatMonthShort}
            formatXLong={formatMonthLong}
            formatY={metric === 'revenue' ? formatCurrencyCompact : (v) => formatNumber(v)}
            formatYAxis={(v) => formatCompact(v)}
            highlightColor={C.petrol}
          />
        )}
      </Panel>

      <Panel
        span={5}
        title="Quais categorias geram mais receita?"
        subtitle="8 categorias com maior receita"
        answer={
          topCategory && (
            <>
              <strong>{topCategory.label}</strong> lidera, com{' '}
              <strong>{formatPercent(topCategory.value / (totalRevenue || 1))}</strong> da receita.
            </>
          )
        }
        empty={data?.revenueByCategory.length === 0}
        {...state}
      >
        {data && (
          <BarList
            data={categoryBars(data.revenueByCategory, { limit: 8, includeOthers: false })}
            seriesLabel="Receita"
            format={formatCurrencyCompact}
            color={SEQUENTIAL[2]}
            highlightColor={C.petrol}
            labelWidth={200}
            rowHeight={30}
          />
        )}
      </Panel>

      <Panel
        span={6}
        title="Em quais estados os pedidos mais atrasam?"
        subtitle="Taxa de atraso, 8 estados com maior taxa"
        answerTone="coral"
        answer={
          delayStates[0] && (
            <>
              <strong>{stateLabel(delayStates[0].state)}</strong> atrasa{' '}
              <strong>{formatPercent(delayStates[0].delayRate)}</strong> dos pedidos,{' '}
              {formatNumber(delayStates[0].delayRate / (avgDelay || 1), 1)}× a média geral.
            </>
          )
        }
        {...state}
      >
        {data && (
          <BarList
            data={delayStates.map((s) => ({
              key: s.state,
              label: `${s.state} · ${stateLabel(s.state)}`,
              shortLabel: s.state,
              value: s.delayRate,
              tone: s.delayRate > avgDelay ? 'highlight' : 'muted',
              extra: [{ label: 'Pedidos', value: formatNumber(s.orders) }],
            }))}
            seriesLabel="Taxa de atraso"
            format={(v) => formatPercent(v)}
            reference={{ value: avgDelay, label: `média ${formatPercent(avgDelay)}` }}
            labelWidth={150}
          />
        )}
      </Panel>

      <Panel
        span={6}
        title="Em quais meses os atrasos aumentaram?"
        subtitle="Taxa de atraso por mês da compra"
        answerTone="coral"
        answer={
          worstMonth && (
            <>
              Pior mês: <strong>{formatMonthLong(worstMonth.month)}</strong>, com{' '}
              <strong>{formatPercent(worstMonth.delayRate)}</strong> dos pedidos atrasados.
            </>
          )
        }
        empty={data?.monthlyDelay.length === 0}
        {...state}
      >
        {data && (
          <TrendChart
            data={data.monthlyDelay.map((m) => ({ x: m.month, y: m.delayRate }))}
            color={C.coral}
            seriesLabel="Taxa de atraso"
            formatX={formatMonthShort}
            formatXLong={formatMonthLong}
            formatY={(v) => formatPercent(v)}
            formatYAxis={(v) => formatPercent(v, 0)}
            height={290}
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
