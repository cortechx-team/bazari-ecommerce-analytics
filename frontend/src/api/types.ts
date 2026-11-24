// Contrato interno das métricas exibidas pelo dashboard. A origem dos dados é
// o cubo agregado estático gerado a partir dos marts do BigQuery.
//
// Convenções:
// - taxas sempre como fração (0.0787 = 7,87%)
// - valores monetários em reais, sem arredondamento
// - meses no formato "YYYY-MM"
// - categorias com a chave crua da dim_bazari__products (category_name)
// - `previous`: as mesmas métricas no período anterior de mesmo tamanho
//   (ex.: 2018 -> 2017). null quando não há base de comparação (todo o período).

export type PeriodPreset = 'all' | '2016' | '2017' | '2018' | 'last-12m';

export interface Filters {
  period: PeriodPreset;
  state: string | null;
  category: string | null;
}

export interface FilterOptions {
  states: string[];
  categories: string[];
  /** Primeiro e último mês com pedidos no dataset */
  minMonth: string;
  maxMonth: string;
}

export interface Meta {
  /** ISO 8601 da última carga dos marts */
  lastUpdated: string;
  source: string;
}

export interface MonthlyPoint {
  month: string;
  revenue: number;
  orders: number;
  avgTicket: number;
}

export interface CategoryValue {
  category: string;
  value: number;
}

export interface StateDelay {
  state: string;
  delayRate: number;
  orders: number;
}

export interface RfmSegment {
  segment: string;
  customers: number;
  revenue: number;
}

/* ---------- Visão geral ---------- */

export interface OverviewKpis {
  revenue: number;
  orders: number;
  avgTicket: number;
  delayRate: number;
  repurchaseRate: number;
}

export interface OverviewData {
  kpis: OverviewKpis;
  previous: OverviewKpis | null;
  monthly: MonthlyPoint[];
  monthlyDelay: { month: string; delayRate: number }[];
  revenueByCategory: CategoryValue[];
  delayByState: StateDelay[];
  rfmSegments: RfmSegment[];
}

/* ---------- Comercial ---------- */

export interface CommercialKpis {
  revenue: number;
  orders: number;
  avgTicket: number;
  customers: number;
  sellers: number;
  avgInstallments: number;
  repurchaseRate: number;
}

export interface CommercialData {
  kpis: CommercialKpis;
  previous: CommercialKpis | null;
  monthly: MonthlyPoint[];
  payments: { type: string; orders: number; revenue: number }[];
  revenueByCategory: CategoryValue[];
  /** Receita por categoria e mês de um ano (sazonalidade) */
  seasonality: { year: number; rows: { category: string; month: number; revenue: number }[] };
  repurchase: {
    ordersPerCustomer: { bucket: string; customers: number }[];
    byCategory: { category: string; rate: number; customers: number }[];
  };
  rfmSegments: RfmSegment[];
  /** Previsão de valor por segmento (modelo de ML; não segue os filtros). Vazio se não publicado. */
  ltvSegments: LtvSegment[];
}

/* ---------- Modelos de ML (resultados fixos, não seguem os filtros) ---------- */

export interface LtvSegment {
  segment: string;
  customers: number;
  shareOfCustomers: number;
  shareOfRevenue: number;
  /** Chance de o cliente comprar de novo nos próximos 6 meses */
  returnRate: number;
  /** Valor esperado por cliente nos próximos 6 meses */
  ltv6mPerCustomer: number;
  /** Valor esperado do segmento inteiro nos próximos 6 meses */
  futureValue6m: number;
  summary: string;
  action: string;
  /** Aumento suposto na taxa de volta com a ação (premissa) */
  upliftAssumption: number;
  estimatedImpact: number;
  referenceDate: string;
}

export interface DelayDriver {
  feature: string;
  rank: number;
  /** Quanto o ROC-AUC cai ao embaralhar a variável (0,31 = 31 pontos) */
  aucDrop: number;
}

export interface DelayRisk {
  group: string;
  orders: number;
  observedDelayRate: number;
  /** Fração dos pedidos que o modelo marcou como "vai atrasar" */
  alertShare: number;
  /** Dos alertas, quantos atrasaram de fato */
  alertPrecision: number;
}

export interface DelayModel {
  threshold: number;
  drivers: DelayDriver[];
  /** Só grupos com volume suficiente (100 pedidos ou mais no teste) */
  riskByState: DelayRisk[];
  riskByCategory: DelayRisk[];
}

/* ---------- Logística ---------- */

export interface LogisticsKpis {
  delayRate: number;
  avgDelayDays: number;
  sellersWithDelayRate: number;
  undeliveredOrders: number;
  avgFreight: number;
  avgDistanceKm: number;
}

export interface CategoryLogistics {
  category: string;
  orders: number;
  delayRate: number;
  avgDelayDays: number;
  avgFreight: number;
}

export interface LogisticsData {
  kpis: LogisticsKpis;
  previous: LogisticsKpis | null;
  monthlyDelay: { month: string; delayRate: number }[];
  delayByState: StateDelay[];
  freightByState: { state: string; avgFreight: number }[];
  /** Pedidos por UF do cliente (compras) e do vendedor (vendas). Pode trazer "others". */
  flowByState: { state: string; purchases: number; sales: number }[];
  delayByDistance: { band: string; delayRate: number; orders: number }[];
  /** Uma linha por categoria: volume, atraso e frete (tabela de detalhe) */
  byCategory: CategoryLogistics[];
  /** Previsão de atraso (modelo de ML; não segue os filtros). null se não publicado. */
  delayModel: DelayModel | null;
}
