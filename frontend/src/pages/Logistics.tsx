import type { CSSProperties } from 'react';
import { logisticsQuery } from '../api/endpoints';
import type { CategoryLogistics, DelayRisk } from '../api/types';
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
import { categoryLabel, featureLabel, stateLabel } from '../lib/labels';
import { comparisonLabel } from '../lib/period';

/** Coral suave da escala de atraso — usado nas barras que não são o destaque. */
const CORAL_SOFT = scaleColor(ALERT_SCALE, 0.45);
/** Volume mínimo para o ranking de atraso por categoria não ser ruído de amostra pequena */
const MIN_ORDERS = 100;
/** Quantas variáveis do modelo mostrar no gráfico de importância */
const TOP_DRIVERS = 6;
/** Queda mínima de ROC-AUC (0,1 pt) para a variável aparecer no gráfico */
const MIN_AUC_DROP = 0.001;
const MODEL_NOTE =
  'Resultado do modelo nos pedidos do período de teste (fim de maio a agosto de 2018), só grupos com 100 pedidos ou mais.';

/** Queda do ROC-AUC (0,312) -> "31,2 pts" */
function formatAucDrop(value: number): string {
  return `${formatNumber(value * 100, 1)} pts`;
}

const RISK_COLUMNS: Column<DelayRisk>[] = [
  {
    key: 'group',
    header: 'Categoria',
    sortValue: (r) => categoryLabel(r.group),
    render: (r) => categoryLabel(r.group),
  },
  { key: 'orders', header: 'Pedidos', numeric: true, sortValue: (r) => r.orders, render: (r) => formatNumber(r.orders) },
  {
    key: 'observed',
    header: 'Atrasaram',
    numeric: true,
    sortValue: (r) => r.observedDelayRate,
    render: (r) => formatPercent(r.observedDelayRate),
  },
  {
    key: 'alertShare',
    header: 'Em alerta',
    numeric: true,
    sortValue: (r) => r.alertShare,
    render: (r) => formatPercent(r.alertShare),
  },
  {
    key: 'precision',
    header: 'Alertas que atrasaram',
    numeric: true,
    sortValue: (r) => r.alertPrecision,
    render: (r) => formatPercent(r.alertPrecision),
  },
];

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

  const model = data?.delayModel ?? null;
  const drivers = model ? model.drivers.filter((d) => d.aucDrop >= MIN_AUC_DROP).slice(0, TOP_DRIVERS) : [];
  const riskStates = model ? model.riskByState.slice(0, 10) : [];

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

      {model && drivers.length > 0 && (
        <>
          <SectionHead
            title="Previsão de atraso"
            description={`Modelo de ML que estima, na hora da compra, se o pedido vai atrasar. Acima da nota ${formatNumber(model.threshold, 2)}, o pedido vira alerta. É um resultado fixo do modelo e não muda com os filtros.`}
          />

          <Panel
            span={6}
            title="O que mais pesa na previsão de atraso?"
            subtitle="Quanto o acerto do modelo (ROC-AUC) cai sem cada informação"
            answerTone="coral"
            answer={
              <>
                <strong>{featureLabel(drivers[0].feature)}</strong> é o que mais pesa: sem essa informação, o acerto cai{' '}
                <strong>{formatAucDrop(drivers[0].aucDrop)}</strong>
                {drivers[1] && <>, contra {formatAucDrop(drivers[1].aucDrop)} da segunda colocada</>}.
              </>
            }
            footnote="ROC-AUC mede o quanto o modelo separa pedidos que atrasam dos que não atrasam (0,5 = sorteio; 1 = perfeito). Variáveis com efeito menor que 0,1 pt ficaram de fora."
            {...state}
          >
            <BarList
              data={drivers.map((d, i) => ({
                key: d.feature,
                label: featureLabel(d.feature),
                value: d.aucDrop,
                tone: i === 0 ? 'highlight' : 'base',
              }))}
              seriesLabel="Queda no acerto"
              format={formatAucDrop}
              color={CORAL_SOFT}
              labelWidth={190}
            />
          </Panel>

          <Panel
            span={6}
            title="Onde o modelo mais alerta, e quanto acerta?"
            subtitle="Estados do cliente com mais pedidos em alerta, 10 maiores"
            answerTone="coral"
            answer={
              riskStates[0] && (
                <>
                  <strong>{stateLabel(riskStates[0].group)}</strong> tem{' '}
                  <strong>{formatPercent(riskStates[0].alertShare)}</strong> dos pedidos em alerta; desses,{' '}
                  {formatPercent(riskStates[0].alertPrecision)} atrasaram de fato.
                </>
              )
            }
            footnote={MODEL_NOTE}
            empty={riskStates.length === 0}
            {...state}
          >
            <BarList
              data={riskStates.map((r, i) => ({
                key: r.group,
                label: stateLabel(r.group),
                shortLabel: r.group,
                value: r.alertShare,
                tone: r.group === filters.state || (!filters.state && i < 3) ? 'highlight' : 'base',
                extra: [
                  { label: 'Atrasaram', value: formatPercent(r.observedDelayRate) },
                  { label: 'Alertas que atrasaram', value: formatPercent(r.alertPrecision) },
                  { label: 'Pedidos', value: formatNumber(r.orders) },
                ],
              }))}
              seriesLabel="Pedidos em alerta"
              format={(v) => formatPercent(v)}
              color={CORAL_SOFT}
              labelWidth={170}
            />
          </Panel>

          <Panel
            span={12}
            title="Como o modelo se sai em cada categoria?"
            subtitle="Pedidos em alerta e quantos desses atrasaram de fato; clique nos cabeçalhos para ordenar"
            footnote={`${MODEL_NOTE} De cada 100 alertas, cerca de 14 viram atraso: use para priorizar o acompanhamento, não como certeza.`}
            bodyHeight={200}
            empty={model.riskByCategory.length === 0}
            {...state}
          >
            <DataTable
              caption="Desempenho do modelo de atraso por categoria"
              rows={model.riskByCategory}
              columns={RISK_COLUMNS}
              rowKey={(r) => r.group}
              initialSort={{ key: 'alertShare', dir: 'desc' }}
              limit={10}
            />
          </Panel>
        </>
      )}
    </div>
  );
}
