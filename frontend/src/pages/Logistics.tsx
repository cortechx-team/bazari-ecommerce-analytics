import type { CSSProperties } from 'react';
import { logisticsQuery } from '../api/endpoints';
import type { CategoryLogistics } from '../api/types';
import { BarList } from '../components/charts/BarList';
import { ColumnChart } from '../components/charts/ColumnChart';
import { PairedBars } from '../components/charts/PairedBars';
import { TrendChart } from '../components/charts/TrendChart';
import { ALERT_SCALE, C, SEQUENTIAL, scaleColor } from '../components/charts/theme';
import { Legend, Panel, SectionHead } from '../components/ui/Card';
import { DataTable, type Column } from '../components/ui/DataTable';
import { Kpi, KpiRow } from '../components/ui/Kpi';
import { useFilters } from '../context/FiltersContext';
import { useApi } from '../hooks/useApi';
import { average, maxBy } from '../lib/chartData';
import { formatCompact, formatCurrency, formatMonthLong, formatMonthShort, formatNumber, formatPercent } from '../lib/format';
import { categoryLabel, stateLabel } from '../lib/labels';
import { comparisonLabel } from '../lib/period';

/** Coral suave da escala de atraso — usado nas barras que não são o destaque. */
const CORAL_SOFT = scaleColor(ALERT_SCALE, 0.45);
/** Volume mínimo para o ranking de atraso por categoria não ser ruído de amostra pequena */
const MIN_ORDERS = 100;
const SELLER_NOTE = 'O dataset não tem transportadora; o vendedor é usado como referência.';

/** "1.000 a 2.000 km" -> "1–2 mil" (rótulo curto do eixo; o tooltip mostra o nome completo) */
function shortBand(band: string): string {
  return band
    .replace(' km', '')
    .replace(/(\d)\.000/g, '$1 mil')
    .replace(/^Até /, 'até ')
    .replace(/^Mais de /, '+')
    .replace(/ mil a (\d+) mil/, '–$1 mil')
    .replace(/ a /, '–');
}

function RateCell({ value, max, strong }: { value: number; max: number; strong: boolean }) {
  return (
    <span className="bar-cell">
      {formatPercent(value)}
      <span className="bar-cell__track" aria-hidden="true">
        <span
          className="bar-cell__fill"
          style={{ '--w': value / (max || 1), background: strong ? C.coral : CORAL_SOFT } as CSSProperties}
        />
      </span>
    </span>
  );
}

export function Logistics() {
  const { filters } = useFilters();
  const { data, loading, refreshing, error, reload } = useApi(logisticsQuery(filters));
  const state = { loading, refreshing, error, onRetry: reload };

  const k = data?.kpis;
  const prev = data?.previous;
  const against = comparisonLabel(filters.period);

  const delayStates = data ? [...data.delayByState].sort((a, b) => b.delayRate - a.delayRate) : [];
  const statesAbove = k ? delayStates.filter((s) => s.delayRate > k.delayRate).length : 0;
  const freightStates = data ? [...data.freightByState].sort((a, b) => b.avgFreight - a.avgFreight) : [];
  // Média simples entre estados (cada UF pesa igual), para comparar regiões
  const avgFreightStates = average(freightStates.map((s) => s.avgFreight));
  const cheapest = freightStates[freightStates.length - 1];
  const worstMonth = data ? maxBy(data.monthlyDelay, (m) => m.delayRate) : undefined;
  const bands = data?.delayByDistance ?? [];
  const worstBand = maxBy(bands, (b) => b.delayRate);

  const byCategory = data?.byCategory ?? [];
  const delayRanking = byCategory
    .filter((c) => c.orders >= MIN_ORDERS)
    .sort((a, b) => b.delayRate - a.delayRate)
    .slice(0, 10);
  const volumeRanking = [...byCategory].sort((a, b) => b.orders - a.orders).slice(0, 10);
  const maxCatDelay = Math.max(0, ...byCategory.map((c) => c.delayRate));
  const top3Delay = new Set(delayRanking.slice(0, 3).map((c) => c.category));
  const maxSellerDelay = data ? Math.max(...data.topDelayedSellers.map((s) => s.delayRate)) : 1;

  // Ordenado por compras, com "Outros" sempre por último
  const flowRaw = data?.flowByState ?? [];
  const flow = [
    ...flowRaw.filter((r) => r.state !== 'others').sort((a, b) => b.purchases - a.purchases),
    ...flowRaw.filter((r) => r.state === 'others'),
  ].map((r) => ({
    key: r.state,
    label: r.state === 'others' ? 'Outros' : r.state,
    muted: r.state === 'others',
    purchases: r.purchases,
    sales: r.sales,
  }));
  const sp = data?.flowByState.find((r) => r.state === 'SP');

  const categoryColumns: Column<CategoryLogistics>[] = [
    {
      key: 'category',
      header: 'Categoria',
      sortValue: (r) => categoryLabel(r.category),
      render: (r) => categoryLabel(r.category),
    },
    { key: 'orders', header: 'Pedidos', numeric: true, sortValue: (r) => r.orders, render: (r) => formatNumber(r.orders) },
    {
      key: 'avgFreight',
      header: 'Frete médio',
      numeric: true,
      sortValue: (r) => r.avgFreight,
      render: (r) => formatCurrency(r.avgFreight),
    },
    {
      key: 'avgDelayDays',
      header: 'Dias de atraso',
      numeric: true,
      sortValue: (r) => r.avgDelayDays,
      render: (r) => formatNumber(r.avgDelayDays, 1),
    },
    {
      key: 'delayRate',
      header: 'Taxa de atraso',
      numeric: true,
      sortValue: (r) => r.delayRate,
      render: (r) => <RateCell value={r.delayRate} max={maxCatDelay} strong={top3Delay.has(r.category)} />,
    },
  ];

  return (
    <div className="grid">
      <KpiRow count={5}>
        <Kpi
          label="Taxa de atraso"
          value={k?.delayRate ?? null}
          format="percent"
          delta={{ previous: prev?.delayRate, better: 'down', mode: 'points', against }}
          note="Entregues após a data estimada"
          loading={loading}
        />
        <Kpi
          label="Dias de atraso"
          value={k?.avgDelayDays ?? null}
          format="decimal"
          suffix=" dias"
          delta={{ previous: prev?.avgDelayDays, better: 'down', against }}
          note="Média nos pedidos atrasados"
          loading={loading}
        />
        <Kpi
          label="Vendedores com atraso"
          value={k?.sellersWithDelayRate ?? null}
          format="percent"
          delta={{ previous: prev?.sellersWithDelayRate, better: 'down', mode: 'points', against }}
          note="Com ao menos um pedido atrasado"
          loading={loading}
        />
        <Kpi
          label="Pedidos não entregues"
          value={k?.undeliveredOrders ?? null}
          format="integer"
          delta={{ previous: prev?.undeliveredOrders, better: 'down', against }}
          note="Cancelados, indisponíveis ou em trânsito"
          loading={loading}
        />
        <Kpi
          label="Frete médio"
          value={k?.avgFreight ?? null}
          format="currency"
          delta={{ previous: prev?.avgFreight, better: 'down', against }}
          note={k ? `Distância média de ${formatNumber(k.avgDistanceKm, 0)} km` : undefined}
          loading={loading}
        />
      </KpiRow>

      <Panel
        span={7}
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
          />
        )}
      </Panel>

      <Panel
        span={5}
        title="Entregas mais distantes atrasam mais?"
        subtitle="Taxa de atraso por distância entre vendedor e cliente"
        answerTone="coral"
        answer={
          worstBand && bands[0] && (
            <>
              Sim: de <strong>{formatPercent(bands[0].delayRate)}</strong> até 100 km para{' '}
              <strong>{formatPercent(worstBand.delayRate)}</strong> acima de 2.000 km.
            </>
          )
        }
        {...state}
      >
        {data && (
          <ColumnChart
            data={bands}
            xKey="band"
            series={[{ key: 'delayRate', label: 'Taxa de atraso', color: CORAL_SOFT }]}
            format={(v) => formatPercent(v)}
            formatAxis={(v) => formatPercent(v, 0)}
            formatX={shortBand}
            highlight={(r) => r.band === worstBand?.band}
            showLabels
            extraTip={(r) => [{ label: 'Pedidos', value: formatNumber(r.orders) }]}
          />
        )}
      </Panel>

      <SectionHead title="Estados" description="Onde os atrasos e o frete pesam mais" />

      <Panel
        span={6}
        title="Qual a taxa de atraso em cada estado?"
        subtitle="Em coral, estados acima da média geral"
        answerTone="coral"
        answer={
          delayStates[0] && (
            <>
              <strong>{statesAbove} de {delayStates.length}</strong> estados ficam acima da média;{' '}
              <strong>{stateLabel(delayStates[0].state)}</strong> lidera com {formatPercent(delayStates[0].delayRate)}.
            </>
          )
        }
        bodyHeight={560}
        {...state}
      >
        {data && k && (
          <BarList
            data={delayStates.map((s) => ({
              key: s.state,
              label: `${s.state} · ${stateLabel(s.state)}`,
              shortLabel: s.state,
              value: s.delayRate,
              tone: s.delayRate > k.delayRate ? 'highlight' : 'muted',
              extra: [{ label: 'Pedidos', value: formatNumber(s.orders) }],
            }))}
            seriesLabel="Taxa de atraso"
            format={(v) => formatPercent(v)}
            reference={{ value: k.delayRate, label: `média ${formatPercent(k.delayRate)}` }}
            rowHeight={22}
            labelWidth={190}
          />
        )}
      </Panel>

      <Panel
        span={6}
        title="Quanto custa o frete em cada estado?"
        subtitle="Frete médio por pedido; em coral, os 5 mais caros"
        answerTone="coral"
        answer={
          freightStates[0] && cheapest && (
            <>
              Em <strong>{stateLabel(freightStates[0].state)}</strong> o frete custa{' '}
              <strong>{formatCurrency(freightStates[0].avgFreight)}</strong>,{' '}
              {formatNumber(freightStates[0].avgFreight / cheapest.avgFreight, 1)}× o de {stateLabel(cheapest.state)}.
            </>
          )
        }
        bodyHeight={560}
        {...state}
      >
        {data && (
          <BarList
            data={freightStates.map((s, i) => ({
              key: s.state,
              label: `${s.state} · ${stateLabel(s.state)}`,
              shortLabel: s.state,
              value: s.avgFreight,
              tone: i < 5 ? 'highlight' : 'base',
            }))}
            seriesLabel="Frete médio"
            format={(v) => formatCurrency(v)}
            reference={{ value: avgFreightStates, label: `média entre estados ${formatCurrency(avgFreightStates)}` }}
            rowHeight={22}
            labelWidth={190}
          />
        )}
      </Panel>

      <Panel
        span={12}
        title="Quais estados mais compram e mais vendem?"
        subtitle="Pedidos por estado do cliente (compras) e do vendedor (vendas)"
        actions={
          <Legend
            items={[
              { label: 'Compras', color: C.petrol },
              { label: 'Vendas', color: SEQUENTIAL[2] },
            ]}
          />
        }
        answer={
          sp && k && (
            <>
              <strong>São Paulo</strong> concentra as vendas: <strong>{formatCompact(sp.sales)}</strong> pedidos
              saem de lá, para {formatCompact(sp.purchases)} comprados no estado.
            </>
          )
        }
        {...state}
      >
        {data && (
          <PairedBars
            data={flow}
            series={[
              { key: 'purchases', label: 'Compras', color: C.petrol },
              { key: 'sales', label: 'Vendas', color: SEQUENTIAL[2] },
            ]}
            format={(v) => formatCompact(v)}
          />
        )}
      </Panel>

      <SectionHead title="Categorias" description="O que atrasa, o que tem volume e quanto custa entregar" />

      <Panel
        span={6}
        title="Qual a relação da categoria com o atraso?"
        subtitle={`Taxa de atraso, 10 categorias com maior taxa entre as que têm ${MIN_ORDERS} pedidos ou mais`}
        answerTone="coral"
        answer={
          delayRanking[0] && (
            <>
              <strong>{categoryLabel(delayRanking[0].category)}</strong> atrasa{' '}
              <strong>{formatPercent(delayRanking[0].delayRate)}</strong> dos pedidos, em{' '}
              {formatNumber(delayRanking[0].orders)} pedidos no período.
            </>
          )
        }
        empty={byCategory.length === 0 && !!data}
        {...state}
      >
        {data && (
          <BarList
            data={delayRanking.map((c, i) => ({
              key: c.category,
              label: categoryLabel(c.category),
              value: c.delayRate,
              tone: i < 3 ? 'highlight' : 'base',
              extra: [{ label: 'Pedidos', value: formatNumber(c.orders) }],
            }))}
            seriesLabel="Taxa de atraso"
            format={(v) => formatPercent(v)}
            color={CORAL_SOFT}
            labelWidth={170}
          />
        )}
      </Panel>

      <Panel
        span={6}
        title="Quais categorias têm mais pedidos?"
        subtitle="Volume de pedidos, 10 maiores categorias"
        answer={
          volumeRanking[0] && (
            <>
              <strong>{categoryLabel(volumeRanking[0].category)}</strong> lidera com{' '}
              <strong>{formatNumber(volumeRanking[0].orders)}</strong> pedidos.
            </>
          )
        }
        empty={byCategory.length === 0 && !!data}
        {...state}
      >
        {data && (
          <BarList
            data={volumeRanking.map((c, i) => ({
              key: c.category,
              label: categoryLabel(c.category),
              value: c.orders,
              tone: i === 0 ? 'highlight' : 'base',
            }))}
            seriesLabel="Pedidos"
            format={(v) => formatCompact(v)}
            color={SEQUENTIAL[2]}
            highlightColor={C.petrol}
            labelWidth={170}
          />
        )}
      </Panel>

      <Panel
        span={12}
        title="Como cada categoria se sai em volume, frete e atraso?"
        subtitle="Detalhe por categoria; clique nos cabeçalhos para ordenar"
        bodyHeight={200}
        empty={byCategory.length === 0 && !!data}
        {...state}
      >
        {data && (
          <DataTable
            caption="Detalhe logístico por categoria"
            rows={byCategory}
            columns={categoryColumns}
            rowKey={(r) => r.category}
            initialSort={{ key: 'orders', dir: 'desc' }}
            limit={12}
          />
        )}
      </Panel>

      <Panel
        span={12}
        title="Quais vendedores mais atrasam entregas?"
        subtitle="Vendedores com mais de 900 pedidos, ordenados pela taxa de atraso"
        footnote={SELLER_NOTE}
        bodyHeight={300}
        {...state}
      >
        {data && (
          <DataTable
            caption="Vendedores com maior taxa de atraso"
            rows={data.topDelayedSellers}
            rowKey={(r) => r.sellerId}
            initialSort={{ key: 'delayRate', dir: 'desc' }}
            columns={[
              {
                key: 'seller',
                header: 'Vendedor',
                render: (s) => (
                  <span className="mono" title={s.sellerId}>
                    {s.sellerId.slice(0, 12)}…
                  </span>
                ),
              },
              { key: 'state', header: 'UF', render: (s) => s.state },
              { key: 'orders', header: 'Pedidos', numeric: true, sortValue: (s) => s.orders, render: (s) => formatNumber(s.orders) },
              {
                key: 'days',
                header: 'Dias de atraso',
                numeric: true,
                sortValue: (s) => s.avgDelayDays,
                render: (s) => formatNumber(s.avgDelayDays, 1),
              },
              {
                key: 'delayRate',
                header: 'Taxa de atraso',
                numeric: true,
                sortValue: (s) => s.delayRate,
                render: (s, i) => <RateCell value={s.delayRate} max={maxSellerDelay} strong={i < 3} />,
              },
            ]}
          />
        )}
      </Panel>
    </div>
  );
}
