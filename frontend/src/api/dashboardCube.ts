import type {
  CommercialData,
  FilterOptions,
  Filters,
  LogisticsData,
  Meta,
  OverviewData,
} from './types';

type CubeFilter = 'ALL' | string;

interface DashboardFilters {
  states: string[];
  categories: string[];
  min_month: string | null;
  max_month: string | null;
}

interface OrderRow {
  month: string;
  state: CubeFilter;
  category: CubeFilter;
  order_status: string;
  payment_type: string;
  payment_installments: number | null;
  order_count: number;
  customer_count: number;
  item_price_amount: number;
  freight_value_amount: number;
}

interface DeliveryRow {
  month: string;
  state: CubeFilter;
  category: CubeFilter;
  seller_id: string;
  seller_state: string | null;
  distance_band: string;
  order_count: number;
  delivered_order_count: number;
  delayed_order_count: number;
  total_delay_days: number;
  total_freight_amount: number;
  freight_order_count: number;
  total_distance_km: number;
  distance_order_count: number;
}

interface RepurchaseRow {
  period: string;
  state: CubeFilter;
  category: CubeFilter;
  customers: number;
  category_repeat_customers: number;
  repeat_customers: number;
}

interface CustomerValueRow {
  period: string;
  state: CubeFilter;
  category: CubeFilter;
  rfm_segment: string;
  customers: number;
  total_orders: number;
  total_spent: number;
}

interface FrequencyRow {
  period: string;
  state: CubeFilter;
  category: CubeFilter;
  bucket: string;
  customers: number;
}

interface SellerRow {
  period: string;
  state: CubeFilter;
  category: CubeFilter;
  sellers: number;
}

interface CustomerRow {
  state: string;
  customers: number;
}

interface ProductRow {
  category: string | null;
  products: number;
}

interface SellerDimensionRow {
  state: string | null;
  city: string | null;
  sellers: number;
  'Record Count': number;
}

interface FlowRow {
  month: string;
  filter_state: string;
  state: string;
  category: CubeFilter;
  side: 'purchase' | 'sale';
  order_count: number;
}

interface DashboardCube {
  generated_at: string;
  project_id: string;
  dataset_id: string;
  filters: DashboardFilters;
  cube: {
    orders: OrderRow[];
    deliveries: DeliveryRow[];
    customer_repurchase: RepurchaseRow[];
    customer_value: CustomerValueRow[];
    customer_frequency: FrequencyRow[];
    sellers: SellerRow[];
    seller_dimension: SellerDimensionRow[];
    customers: CustomerRow[];
    products: ProductRow[];
    flow: FlowRow[];
  };
}

let snapshotPromise: Promise<DashboardCube> | undefined;

function isDashboardCube(value: unknown): value is DashboardCube {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as Partial<DashboardCube>;
  return (
    typeof snapshot.generated_at === 'string' &&
    typeof snapshot.project_id === 'string' &&
    typeof snapshot.dataset_id === 'string' &&
    !!snapshot.filters &&
    Array.isArray(snapshot.filters.states) &&
    Array.isArray(snapshot.filters.categories) &&
    !!snapshot.cube &&
    Array.isArray(snapshot.cube.orders) &&
    Array.isArray(snapshot.cube.deliveries) &&
    Array.isArray(snapshot.cube.customer_repurchase) &&
    Array.isArray(snapshot.cube.customer_value) &&
    Array.isArray(snapshot.cube.customer_frequency) &&
    Array.isArray(snapshot.cube.sellers) &&
    Array.isArray(snapshot.cube.seller_dimension) &&
    Array.isArray(snapshot.cube.customers) &&
    Array.isArray(snapshot.cube.products) &&
    Array.isArray(snapshot.cube.flow)
  );
}

export function dashboardCube(): Promise<DashboardCube> {
  if (!snapshotPromise) {
    const url = `${import.meta.env.BASE_URL}data/dashboard.json`;
    snapshotPromise = fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Não foi possível carregar os dados do dashboard (HTTP ${response.status}).`);
        }
        const content: unknown = await response.json();
        if (!isDashboardCube(content)) {
          throw new Error('O arquivo de dados do dashboard tem um formato inválido.');
        }
        return content;
      })
      .catch((error: unknown) => {
        snapshotPromise = undefined;
        throw error;
      });
  }
  return snapshotPromise;
}

export function metaFromCube(cube: DashboardCube): Meta {
  return { lastUpdated: cube.generated_at, source: `${cube.project_id}.${cube.dataset_id}` };
}

export function filtersFromCube(cube: DashboardCube): FilterOptions {
  const months = cube.cube.orders
    .filter((row) => row.month !== 'ALL' && row.state === 'ALL' && row.category === 'ALL')
    .map((row) => row.month);
  const uniqueMonths = [...new Set(months)].sort();
  return {
    states: cube.filters.states,
    categories: cube.filters.categories,
    minMonth: uniqueMonths[0] ?? '',
    maxMonth: uniqueMonths[uniqueMonths.length - 1] ?? '',
  };
}

const value = (number: number | null | undefined): number => Number(number ?? 0);

function everyMonth(cube: DashboardCube): string[] {
  return [...new Set(cube.cube.orders.map((row) => row.month).filter((month) => month !== 'ALL'))].sort();
}

function monthOffset(month: string, offset: number): string {
  const [year, part] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, part - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthsFor(cube: DashboardCube, period: Filters['period']): string[] {
  const months = everyMonth(cube);
  if (period === 'all') return months;
  if (period === 'last-12m') {
    const max = months[months.length - 1];
    if (!max) return [];
    const first = monthOffset(max, -11);
    return months.filter((month) => month >= first && month <= max);
  }
  return months.filter((month) => month.startsWith(`${period}-`));
}

function previousPeriod(period: Filters['period']): Filters['period'] | null {
  if (period === '2018') return '2017';
  if (period === '2017') return '2016';
  return null;
}

function previousMonths(cube: DashboardCube, period: Filters['period']): string[] {
  if (period === 'last-12m') {
    const current = monthsFor(cube, period);
    const first = current[0];
    if (!first) return [];
    const previousEnd = monthOffset(first, -1);
    const previousStart = monthOffset(previousEnd, -11);
    return everyMonth(cube).filter((month) => month >= previousStart && month <= previousEnd);
  }
  const previous = previousPeriod(period);
  return previous ? monthsFor(cube, previous) : [];
}

function matchesFilter(
  row: { state: CubeFilter; category: CubeFilter },
  filters: Filters,
): boolean {
  return row.state === (filters.state ?? 'ALL') && row.category === (filters.category ?? 'ALL');
}

function validSales(rows: OrderRow[]): OrderRow[] {
  return rows.filter((row) => !['canceled', 'unavailable'].includes(row.order_status));
}

function orderRows(
  cube: DashboardCube,
  filters: Filters,
  months: string[],
  view: 'totals' | 'categories' = 'totals',
): OrderRow[] {
  const state = filters.state ?? 'ALL';
  const allowedMonths = new Set(months);
  return validSales(cube.cube.orders).filter(
    (row) =>
      allowedMonths.has(row.month) &&
      row.state === state &&
      (view === 'totals'
        ? row.category === (filters.category ?? 'ALL')
        : row.category !== 'ALL' && (!filters.category || row.category === filters.category)),
  );
}

function deliveryRows(cube: DashboardCube, filters: Filters, months: string[]): DeliveryRow[] {
  const allowedMonths = new Set(months);
  return cube.cube.deliveries.filter(
    (row) =>
      allowedMonths.has(row.month) &&
      matchesFilter(row, filters),
  );
}

function totals(rows: OrderRow[]) {
  const revenue = rows.reduce((sum, row) => sum + value(row.item_price_amount), 0);
  const orders = rows.reduce((sum, row) => sum + value(row.order_count), 0);
  const installmentTotal = rows.reduce(
    (sum, row) => sum + value(row.payment_installments) * value(row.order_count),
    0,
  );
  return {
    revenue,
    orders,
    avgTicket: orders ? revenue / orders : 0,
    avgInstallments: orders ? installmentTotal / orders : 0,
  };
}

function deliveryTotals(rows: DeliveryRow[]) {
  const orders = rows.reduce((sum, row) => sum + value(row.order_count), 0);
  const delivered = rows.reduce((sum, row) => sum + value(row.delivered_order_count), 0);
  const delayed = rows.reduce((sum, row) => sum + value(row.delayed_order_count), 0);
  const delayedDays = rows.reduce((sum, row) => sum + value(row.total_delay_days), 0);
  const freightCount = rows.reduce((sum, row) => sum + value(row.freight_order_count), 0);
  const freight = rows.reduce((sum, row) => sum + value(row.total_freight_amount), 0);
  const distanceCount = rows.reduce((sum, row) => sum + value(row.distance_order_count), 0);
  const distance = rows.reduce((sum, row) => sum + value(row.total_distance_km), 0);
  const sellers = new Map<string, { delivered: number; delayed: number }>();
  for (const row of rows) {
    if (row.seller_id === 'ALL') continue;
    const seller = sellers.get(row.seller_id) ?? { delivered: 0, delayed: 0 };
    seller.delivered += value(row.delivered_order_count);
    seller.delayed += value(row.delayed_order_count);
    sellers.set(row.seller_id, seller);
  }
  const activeSellers = [...sellers.values()].filter((seller) => seller.delivered > 0);
  return {
    orders,
    delivered,
    delayed,
    delayRate: delivered ? delayed / delivered : 0,
    avgDelayDays: delayed ? delayedDays / delayed : 0,
    undeliveredOrders: Math.max(0, orders - delivered),
    avgFreight: freightCount ? freight / freightCount : 0,
    avgDistanceKm: distanceCount ? distance / distanceCount : 0,
    sellersWithDelayRate: activeSellers.length
      ? activeSellers.filter((seller) => seller.delayed > 0).length / activeSellers.length
      : 0,
  };
}

function groupBy<T>(rows: T[], keyOf: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  return groups;
}

function repurchaseTotals(cube: DashboardCube, filters: Filters, period: string = filters.period) {
  const row = cube.cube.customer_repurchase.find(
    (item) => item.period === period && matchesFilter(item, filters),
  );
  const customers = value(row?.customers);
  const repeat = value(filters.category ? row?.category_repeat_customers : row?.repeat_customers);
  return { customers, repeatRate: customers ? repeat / customers : 0 };
}

function rfmRows(cube: DashboardCube, filters: Filters, period: string = filters.period) {
  return cube.cube.customer_value.filter(
    (row) => row.period === period && matchesFilter(row, filters),
  );
}

function summary(cube: DashboardCube, filters: Filters, months: string[], period: string = filters.period) {
  const sales = totals(orderRows(cube, filters, months));
  const logistics = deliveryTotals(deliveryRows(cube, filters, months));
  const repurchase = repurchaseTotals(cube, filters, period);
  return {
    revenue: sales.revenue,
    orders: sales.orders,
    avgTicket: sales.avgTicket,
    delayRate: logistics.delayRate,
    repurchaseRate: repurchase.repeatRate,
  };
}

function monthlySales(cube: DashboardCube, filters: Filters, months: string[]) {
  const rows = orderRows(cube, filters, months);
  return [...groupBy(rows, (row) => row.month)]
    .map(([month, group]) => {
      const totals = totalsForOrders(group);
      return { month, revenue: totals.revenue, orders: totals.orders, avgTicket: totals.avgTicket };
    })
    .sort((a, b) => a.month.localeCompare(b.month));
}

function totalsForOrders(rows: OrderRow[]) {
  const revenue = rows.reduce((sum, row) => sum + value(row.item_price_amount), 0);
  const orders = rows.reduce((sum, row) => sum + value(row.order_count), 0);
  return { revenue, orders, avgTicket: orders ? revenue / orders : 0 };
}

function monthlyDelay(cube: DashboardCube, filters: Filters, months: string[]) {
  const rows = deliveryRows(cube, filters, months);
  return [...groupBy(rows, (row) => row.month)]
    .map(([month, group]) => {
      const delivered = group.reduce((sum, row) => sum + value(row.delivered_order_count), 0);
      const delayed = group.reduce((sum, row) => sum + value(row.delayed_order_count), 0);
      return { month, delayRate: delivered ? delayed / delivered : 0 };
    })
    .sort((a, b) => a.month.localeCompare(b.month));
}

function revenueByCategory(cube: DashboardCube, filters: Filters, months: string[]) {
  return [...groupBy(orderRows(cube, filters, months, 'categories'), (row) => row.category)]
    .map(([category, rows]) => ({
      category,
      value: rows.reduce((sum, row) => sum + value(row.item_price_amount), 0),
    }))
    .sort((a, b) => b.value - a.value);
}

function delayByState(cube: DashboardCube, filters: Filters, months: string[]) {
  const allowedMonths = new Set(months);
  const rows = cube.cube.deliveries.filter(
    (row) =>
      allowedMonths.has(row.month) &&
      row.state !== 'ALL' &&
      row.category === (filters.category ?? 'ALL') &&
      (!filters.state || row.state === filters.state),
  );
  return [...groupBy(rows, (row) => row.state)]
    .map(([state, group]) => {
      const delivered = group.reduce((sum, row) => sum + value(row.delivered_order_count), 0);
      const delayed = group.reduce((sum, row) => sum + value(row.delayed_order_count), 0);
      return { state, delayRate: delivered ? delayed / delivered : 0, orders: delivered };
    })
    .sort((a, b) => b.delayRate - a.delayRate);
}

function rfmSegments(cube: DashboardCube, filters: Filters) {
  return rfmRows(cube, filters).map((row) => ({
    segment: row.rfm_segment,
    customers: value(row.customers),
    revenue: value(row.total_spent),
  }));
}

export function overviewFromCube(cube: DashboardCube, filters: Filters): OverviewData {
  const months = monthsFor(cube, filters.period);
  const comparison = previousMonths(cube, filters.period);
  const comparisonPeriod =
    filters.period === 'last-12m'
      ? 'previous-12m'
      : previousPeriod(filters.period) ?? 'all';
  return {
    kpis: summary(cube, filters, months),
    previous: comparison.length ? summary(cube, filters, comparison, comparisonPeriod) : null,
    monthly: monthlySales(cube, filters, months),
    monthlyDelay: monthlyDelay(cube, filters, months),
    revenueByCategory: revenueByCategory(cube, filters, months),
    delayByState: delayByState(cube, filters, months),
    rfmSegments: rfmSegments(cube, filters),
  };
}

function filtersForSales(cube: DashboardCube, filters: Filters) {
  const months = monthsFor(cube, filters.period);
  return { months, rows: orderRows(cube, filters, months), totals: totals(orderRows(cube, filters, months)) };
}

function sellerCount(cube: DashboardCube, filters: Filters, period: string = filters.period): number {
  const row = cube.cube.sellers.find(
    (item) => item.period === period && matchesFilter(item, filters),
  );
  return value(row?.sellers);
}

function payments(cube: DashboardCube, filters: Filters, months: string[]) {
  const rows = orderRows(cube, filters, months);
  return [...groupBy(rows, (row) => row.payment_type)]
    .map(([type, group]) => ({
      type,
      orders: group.reduce((sum, row) => sum + value(row.order_count), 0),
      revenue: group.reduce((sum, row) => sum + value(row.item_price_amount), 0),
    }))
    .sort((a, b) => b.orders - a.orders);
}

function seasonality(cube: DashboardCube, filters: Filters, months: string[]) {
  const year =
    filters.period === 'all'
      ? 2017
      : filters.period === 'last-12m'
        ? Number(months[months.length - 1]?.slice(0, 4) ?? 2018)
        : Number(filters.period);
  const selectedMonths = months.filter((month) => month.startsWith(`${year}-`));
  const orderRowsForSeason = orderRows(cube, filters, selectedMonths, 'categories');
  const grouped = groupBy(orderRowsForSeason, (row) => `${row.category}|${row.month}`);
  return {
    year,
    rows: [...grouped].map(([key, rows]) => {
      const [category, month] = key.split('|');
      return {
        category,
        month: Number(month.slice(5, 7)),
        revenue: rows.reduce((sum, row) => sum + value(row.item_price_amount), 0),
      };
    }),
  };
}

function repurchaseByCategory(cube: DashboardCube, filters: Filters) {
  const rows = cube.cube.customer_repurchase.filter(
    (row) =>
      row.period === filters.period &&
      row.state === (filters.state ?? 'ALL') &&
      row.category !== 'ALL' &&
      (!filters.category || row.category === filters.category),
  );
  return rows.map((row) => ({
    category: row.category,
    rate: row.customers ? value(row.category_repeat_customers) / value(row.customers) : 0,
    customers: value(row.customers),
  }));
}

function ordersPerCustomer(cube: DashboardCube, filters: Filters) {
  return cube.cube.customer_frequency
    .filter((row) => row.period === filters.period && matchesFilter(row, filters))
    .map((row) => ({ bucket: row.bucket, customers: value(row.customers) }))
    .sort((a, b) => a.bucket.localeCompare(b.bucket, undefined, { numeric: true }));
}

export function commercialFromCube(cube: DashboardCube, filters: Filters): CommercialData {
  const { months, totals: sales } = filtersForSales(cube, filters);
  const comparison = previousMonths(cube, filters.period);
  const comparisonPeriod =
    filters.period === 'last-12m'
      ? 'previous-12m'
      : previousPeriod(filters.period) ?? 'all';
  const repeat = repurchaseTotals(cube, filters);
  const previousRepeat = repurchaseTotals(cube, filters, comparisonPeriod);
  const rfm = rfmSegments(cube, filters);
  const kpis = {
    revenue: sales.revenue,
    orders: sales.orders,
    avgTicket: sales.avgTicket,
    customers: repeat.customers,
    sellers: sellerCount(cube, filters),
    avgInstallments: sales.avgInstallments,
    repurchaseRate: repeat.repeatRate,
  };
  let previous: CommercialData['previous'] = null;
  if (comparison.length) {
    const prevSales = totals(orderRows(cube, filters, comparison));
    previous = {
      revenue: prevSales.revenue,
      orders: prevSales.orders,
      avgTicket: prevSales.avgTicket,
      customers: previousRepeat.customers,
      sellers: sellerCount(cube, filters, comparisonPeriod),
      avgInstallments: prevSales.avgInstallments,
      repurchaseRate: previousRepeat.repeatRate,
    };
  }
  return {
    kpis,
    previous,
    monthly: monthlySales(cube, filters, months),
    payments: payments(cube, filters, months),
    revenueByCategory: revenueByCategory(cube, filters, months),
    seasonality: seasonality(cube, filters, months),
    repurchase: {
      ordersPerCustomer: ordersPerCustomer(cube, filters),
      byCategory: repurchaseByCategory(cube, filters),
    },
    rfmSegments: rfm,
  };
}

const DISTANCE_LABELS: Record<string, string> = {
  '0-100': 'Até 100 km',
  '101-500': '101 a 500 km',
  '501-1000': '501 a 1.000 km',
  '1001-2000': '1.001 a 2.000 km',
  '2000+': 'Mais de 2.000 km',
  unknown: 'Distância desconhecida',
};
const DISTANCE_ORDER = [
  DISTANCE_LABELS['0-100'],
  DISTANCE_LABELS['101-500'],
  DISTANCE_LABELS['501-1000'],
  DISTANCE_LABELS['1001-2000'],
  DISTANCE_LABELS['2000+'],
  DISTANCE_LABELS.unknown,
];

function deliveryByState(cube: DashboardCube, filters: Filters, months: string[]) {
  return delayByState(cube, filters, months);
}

function freightByState(cube: DashboardCube, filters: Filters, months: string[]) {
  const allowedMonths = new Set(months);
  const rows = cube.cube.deliveries.filter(
    (row) =>
      allowedMonths.has(row.month) &&
      row.state !== 'ALL' &&
      row.category === (filters.category ?? 'ALL') &&
      (!filters.state || row.state === filters.state),
  );
  return [...groupBy(rows, (row) => row.state)].map(([state, group]) => {
    const total = group.reduce((sum, row) => sum + value(row.total_freight_amount), 0);
    const count = group.reduce((sum, row) => sum + value(row.freight_order_count), 0);
    return { state, avgFreight: count ? total / count : 0 };
  });
}

function flowByState(cube: DashboardCube, filters: Filters, months: string[]) {
  const allowedMonths = new Set(months);
  const rows = cube.cube.flow.filter(
    (row) =>
      allowedMonths.has(row.month) &&
      row.category === (filters.category ?? 'ALL') &&
      (row.side === 'sale'
        ? row.filter_state === (filters.state ?? 'ALL')
        : !filters.state || row.filter_state === filters.state),
  );
  const counts = new Map<string, { purchases: number; sales: number }>();
  for (const row of rows) {
    const item = counts.get(row.state) ?? { purchases: 0, sales: 0 };
    if (row.side === 'purchase') item.purchases += value(row.order_count);
    else item.sales += value(row.order_count);
    counts.set(row.state, item);
  }
  return [...counts].map(([state, values]) => ({ state, ...values }));
}

function byDistance(cube: DashboardCube, filters: Filters, months: string[]) {
  const rows = deliveryRows(cube, filters, months);
  return [...groupBy(rows, (row) => row.distance_band)]
    .map(([band, group]) => {
      const delivered = group.reduce((sum, row) => sum + value(row.delivered_order_count), 0);
      const delayed = group.reduce((sum, row) => sum + value(row.delayed_order_count), 0);
      return {
        band: DISTANCE_LABELS[band] ?? band,
        delayRate: delivered ? delayed / delivered : 0,
        orders: delivered,
      };
    })
    .sort((a, b) => DISTANCE_ORDER.indexOf(a.band) - DISTANCE_ORDER.indexOf(b.band));
}

function logisticsByCategory(cube: DashboardCube, filters: Filters, months: string[]) {
  const allowedMonths = new Set(months);
  const rows = cube.cube.deliveries.filter(
    (row) =>
      allowedMonths.has(row.month) &&
      row.state === (filters.state ?? 'ALL') &&
      row.category !== 'ALL' &&
      (!filters.category || row.category === filters.category),
  );
  return [...groupBy(rows, (row) => row.category)].map(([category, group]) => {
    const totals = deliveryTotals(group);
    return {
      category,
      orders: totals.delivered,
      delayRate: totals.delayRate,
      avgDelayDays: totals.avgDelayDays,
      avgFreight: totals.avgFreight,
    };
  });
}

function topDelayedSellers(cube: DashboardCube, filters: Filters, months: string[]) {
  const rows = deliveryRows(cube, filters, months).filter((row) => row.seller_id !== 'ALL');
  return [...groupBy(rows, (row) => row.seller_id)]
    .map(([sellerId, group]) => {
      const totals = deliveryTotals(group);
      return {
        sellerId,
        state: group.find((row) => row.seller_state)?.seller_state ?? 'unknown',
        orders: totals.delivered,
        delayRate: totals.delayRate,
        avgDelayDays: totals.avgDelayDays,
      };
    })
    .filter((row) => row.orders >= 900)
    .sort((a, b) => b.delayRate - a.delayRate);
}

export function logisticsFromCube(cube: DashboardCube, filters: Filters): LogisticsData {
  const months = monthsFor(cube, filters.period);
  const comparison = previousMonths(cube, filters.period);
  const metrics = deliveryTotals(deliveryRows(cube, filters, months));
  const previousMetrics = comparison.length
    ? deliveryTotals(deliveryRows(cube, filters, comparison))
    : null;
  return {
    kpis: {
      delayRate: metrics.delayRate,
      avgDelayDays: metrics.avgDelayDays,
      sellersWithDelayRate: metrics.sellersWithDelayRate,
      undeliveredOrders: metrics.undeliveredOrders,
      avgFreight: metrics.avgFreight,
      avgDistanceKm: metrics.avgDistanceKm,
    },
    previous: previousMetrics
      ? {
          delayRate: previousMetrics.delayRate,
          avgDelayDays: previousMetrics.avgDelayDays,
          sellersWithDelayRate: previousMetrics.sellersWithDelayRate,
          undeliveredOrders: previousMetrics.undeliveredOrders,
          avgFreight: previousMetrics.avgFreight,
          avgDistanceKm: previousMetrics.avgDistanceKm,
        }
      : null,
    monthlyDelay: monthlyDelay(cube, filters, months),
    delayByState: deliveryByState(cube, filters, months),
    freightByState: freightByState(cube, filters, months),
    flowByState: flowByState(cube, filters, months),
    delayByDistance: byDistance(cube, filters, months),
    byCategory: logisticsByCategory(cube, filters, months),
    topDelayedSellers: topDelayedSellers(cube, filters, months),
  };
}
