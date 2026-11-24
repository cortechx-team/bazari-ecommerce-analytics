import type {
  CommercialData,
  FilterOptions,
  Filters,
  LogisticsData,
  Meta,
  OverviewData,
} from '../api/types';

export const meta: Meta = {
  lastUpdated: '2026-11-20T17:00:00Z',
  source: 'cortechx_dw (marts agregados)',
};

export const filterOptions: FilterOptions = {
  states: [
    'SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA', 'DF', 'GO', 'PE',
    'CE', 'ES', 'MT', 'MS', 'PA', 'PB', 'RN', 'AL', 'PI', 'MA',
    'SE', 'RO', 'TO', 'AM', 'AC', 'AP', 'RR',
  ],
  categories: [
    'bed_bath_table',
    'health_beauty',
    'sports_leisure',
    'furniture_decor',
    'computers_accessories',
    'housewares',
    'watches_gifts',
    'telephony',
    'garden_tools',
    'auto',
    'toys',
    'cool_stuff',
    'perfumery',
    'baby',
    'electronics',
    'stationery',
    'office_furniture',
    'pet_shop',
  ],
  minMonth: '2016-10',
  maxMonth: '2018-08',
};

const ALL_MONTHS = [
  { month: '2016-10', revenue: 49500, orders: 324, avgTicket: 152.78, delayRate: 0.052 },
  { month: '2016-12', revenue: 19600, orders: 140, avgTicket: 140.0, delayRate: 0.043 },
  { month: '2017-01', revenue: 120300, orders: 800, avgTicket: 150.38, delayRate: 0.038 },
  { month: '2017-02', revenue: 247300, orders: 1650, avgTicket: 149.88, delayRate: 0.042 },
  { month: '2017-03', revenue: 374300, orders: 2540, avgTicket: 147.36, delayRate: 0.055 },
  { month: '2017-04', revenue: 359800, orders: 2300, avgTicket: 156.43, delayRate: 0.048 },
  { month: '2017-05', revenue: 506400, orders: 3550, avgTicket: 142.65, delayRate: 0.059 },
  { month: '2017-06', revenue: 434000, orders: 3140, avgTicket: 138.22, delayRate: 0.061 },
  { month: '2017-07', revenue: 492300, orders: 3880, avgTicket: 126.88, delayRate: 0.065 },
  { month: '2017-08', revenue: 567000, orders: 4190, avgTicket: 135.32, delayRate: 0.071 },
  { month: '2017-09', revenue: 627100, orders: 4150, avgTicket: 151.11, delayRate: 0.082 },
  { month: '2017-10', revenue: 664900, orders: 4470, avgTicket: 148.75, delayRate: 0.078 },
  { month: '2017-11', revenue: 1194900, orders: 7300, avgTicket: 163.68, delayRate: 0.098 },
  { month: '2017-12', revenue: 742600, orders: 5510, avgTicket: 134.77, delayRate: 0.115 },
  { month: '2018-01', revenue: 951800, orders: 7070, avgTicket: 134.63, delayRate: 0.108 },
  { month: '2018-02', revenue: 844200, orders: 6560, avgTicket: 128.69, delayRate: 0.132 },
  { month: '2018-03', revenue: 983200, orders: 7010, avgTicket: 140.26, delayRate: 0.165 },
  { month: '2018-04', revenue: 996500, orders: 6840, avgTicket: 145.69, delayRate: 0.089 },
  { month: '2018-05', revenue: 996500, orders: 6750, avgTicket: 147.63, delayRate: 0.076 },
  { month: '2018-06', revenue: 865200, orders: 6100, avgTicket: 141.84, delayRate: 0.074 },
  { month: '2018-07', revenue: 894000, orders: 6160, avgTicket: 145.13, delayRate: 0.068 },
  { month: '2018-08', revenue: 850400, orders: 6350, avgTicket: 133.92, delayRate: 0.059 },
];

const BASE_REVENUE_BY_CATEGORY = [
  { category: 'bed_bath_table', value: 1712580 },
  { category: 'health_beauty', value: 1441200 },
  { category: 'computers_accessories', value: 1264300 },
  { category: 'furniture_decor', value: 1156800 },
  { category: 'watches_gifts', value: 1138200 },
  { category: 'sports_leisure', value: 1084900 },
  { category: 'housewares', value: 832000 },
  { category: 'auto', value: 753400 },
  { category: 'garden_tools', value: 584200 },
  { category: 'cool_stuff', value: 531000 },
  { category: 'toys', value: 483000 },
  { category: 'baby', value: 421000 },
  { category: 'perfumery', value: 399000 },
  { category: 'telephony', value: 323000 },
  { category: 'office_furniture', value: 273000 },
  { category: 'stationery', value: 231000 },
  { category: 'pet_shop', value: 214000 },
  { category: 'others', value: 657520 },
];

const BASE_DELAY_BY_STATE = [
  { state: 'AL', delayRate: 0.245, orders: 410 },
  { state: 'MA', delayRate: 0.218, orders: 740 },
  { state: 'PA', delayRate: 0.205, orders: 980 },
  { state: 'CE', delayRate: 0.198, orders: 1340 },
  { state: 'PI', delayRate: 0.185, orders: 490 },
  { state: 'BA', delayRate: 0.162, orders: 3380 },
  { state: 'SE', delayRate: 0.158, orders: 350 },
  { state: 'PB', delayRate: 0.151, orders: 530 },
  { state: 'RN', delayRate: 0.147, orders: 480 },
  { state: 'RJ', delayRate: 0.112, orders: 12852 },
  { state: 'PE', delayRate: 0.108, orders: 1650 },
  { state: 'ES', delayRate: 0.089, orders: 2060 },
  { state: 'DF', delayRate: 0.081, orders: 2140 },
  { state: 'GO', delayRate: 0.079, orders: 2020 },
  { state: 'MG', delayRate: 0.075, orders: 11635 },
  { state: 'MS', delayRate: 0.071, orders: 710 },
  { state: 'MT', delayRate: 0.069, orders: 910 },
  { state: 'RS', delayRate: 0.067, orders: 5466 },
  { state: 'SC', delayRate: 0.063, orders: 3630 },
  { state: 'PR', delayRate: 0.059, orders: 5045 },
  { state: 'TO', delayRate: 0.058, orders: 280 },
  { state: 'RO', delayRate: 0.055, orders: 250 },
  { state: 'SP', delayRate: 0.052, orders: 41746 },
  { state: 'AM', delayRate: 0.048, orders: 150 },
  { state: 'AC', delayRate: 0.041, orders: 80 },
  { state: 'AP', delayRate: 0.038, orders: 70 },
  { state: 'RR', delayRate: 0.032, orders: 45 },
];

const BASE_RFM = [
  { segment: 'campeões', customers: 1420, revenue: 1180000 },
  { segment: 'fiéis', customers: 3850, revenue: 1650000 },
  { segment: 'novos de alto valor', customers: 4120, revenue: 1920000 },
  { segment: 'novos', customers: 18600, revenue: 2450000 },
  { segment: 'precisam de atenção', customers: 22400, revenue: 2890000 },
  { segment: 'em risco', customers: 12500, revenue: 1840000 },
  { segment: 'hibernando', customers: 32510, revenue: 2620000 },
];

function filterMonths(filters: Filters) {
  if (filters.period === '2016') {
    return ALL_MONTHS.filter((m) => m.month.startsWith('2016'));
  }
  if (filters.period === '2017') {
    return ALL_MONTHS.filter((m) => m.month.startsWith('2017'));
  }
  if (filters.period === '2018') {
    return ALL_MONTHS.filter((m) => m.month.startsWith('2018'));
  }
  if (filters.period === 'last-12m') {
    return ALL_MONTHS.slice(-12);
  }
  return ALL_MONTHS;
}

function scaleMultiplier(filters: Filters): number {
  let m = 1;
  if (filters.period === '2016') m *= 0.01;
  else if (filters.period === '2017') m *= 0.46;
  else if (filters.period === '2018') m *= 0.53;
  else if (filters.period === 'last-12m') m *= 0.68;

  if (filters.state) m *= 0.18;
  if (filters.category) m *= 0.12;
  return m;
}

export function overview(filters: Filters): OverviewData {
  const mult = scaleMultiplier(filters);
  const months = filterMonths(filters);

  const kpis = {
    revenue: Math.round(12700000 * mult),
    orders: Math.round(98700 * mult),
    avgTicket: 128.67,
    delayRate: 0.0787,
    repurchaseRate: 0.03,
  };

  const previous =
    filters.period === 'all' || filters.period === '2016'
      ? null
      : {
          revenue: Math.round(kpis.revenue * 0.88),
          orders: Math.round(kpis.orders * 0.91),
          avgTicket: 124.5,
          delayRate: 0.071,
          repurchaseRate: 0.028,
        };

  return {
    kpis,
    previous,
    monthly: months.map((m) => ({
      month: m.month,
      revenue: Math.round(m.revenue * (filters.state || filters.category ? mult : 1)),
      orders: Math.round(m.orders * (filters.state || filters.category ? mult : 1)),
      avgTicket: m.avgTicket,
    })),
    monthlyDelay: months.map((m) => ({
      month: m.month,
      delayRate: m.delayRate,
    })),
    revenueByCategory: filters.category
      ? BASE_REVENUE_BY_CATEGORY.filter((c) => c.category === filters.category)
      : BASE_REVENUE_BY_CATEGORY.map((c) => ({ ...c, value: Math.round(c.value * mult) })),
    delayByState: filters.state
      ? BASE_DELAY_BY_STATE.filter((s) => s.state === filters.state)
      : BASE_DELAY_BY_STATE,
    rfmSegments: BASE_RFM.map((r) => ({
      ...r,
      customers: Math.round(r.customers * mult),
      revenue: Math.round(r.revenue * mult),
    })),
  };
}

export function commercial(filters: Filters): CommercialData {
  const mult = scaleMultiplier(filters);
  const months = filterMonths(filters);

  const kpis = {
    revenue: Math.round(12700000 * mult),
    orders: Math.round(98700 * mult),
    avgTicket: 128.67,
    customers: Math.round(95400 * mult),
    sellers: Math.round(3100 * (filters.state ? 0.35 : 1)),
    avgInstallments: 3.3,
    repurchaseRate: 0.03,
  };

  const previous =
    filters.period === 'all' || filters.period === '2016'
      ? null
      : {
          revenue: Math.round(kpis.revenue * 0.88),
          orders: Math.round(kpis.orders * 0.91),
          avgTicket: 124.5,
          customers: Math.round(kpis.customers * 0.9),
          sellers: Math.round(kpis.sellers * 0.93),
          avgInstallments: 3.2,
          repurchaseRate: 0.028,
        };

  const seasonYear = filters.period === '2018' ? 2018 : 2017;
  const top8Cats = BASE_REVENUE_BY_CATEGORY.slice(0, 8).map((c) => c.category);
  const seasonRows: { category: string; month: number; revenue: number }[] = [];
  const maxMonth = seasonYear === 2018 ? 8 : 12;

  top8Cats.forEach((cat, catIdx) => {
    for (let m = 1; m <= maxMonth; m++) {
      const peakM = (catIdx % 4) + 5; // pico entre maio e agosto
      const factor = m === peakM ? 1.7 : 0.8 + 0.3 * Math.sin((m + catIdx) / 2);
      seasonRows.push({
        category: cat,
        month: m,
        revenue: Math.round(45000 * factor * mult),
      });
    }
  });

  return {
    kpis,
    previous,
    monthly: months.map((m) => ({
      month: m.month,
      revenue: Math.round(m.revenue * (filters.state || filters.category ? mult : 1)),
      orders: Math.round(m.orders * (filters.state || filters.category ? mult : 1)),
      avgTicket: m.avgTicket,
    })),
    payments: [
      { type: 'credit_card', orders: Math.round(76795 * mult), revenue: Math.round(12542000 * mult) },
      { type: 'boleto', orders: Math.round(19784 * mult), revenue: Math.round(2869000 * mult) },
      { type: 'voucher', orders: Math.round(3866 * mult), revenue: Math.round(379000 * mult) },
      { type: 'debit_card', orders: Math.round(1529 * mult), revenue: Math.round(217000 * mult) },
    ],
    revenueByCategory: filters.category
      ? BASE_REVENUE_BY_CATEGORY.filter((c) => c.category === filters.category)
      : BASE_REVENUE_BY_CATEGORY.map((c) => ({ ...c, value: Math.round(c.value * mult) })),
    seasonality: {
      year: seasonYear,
      rows: seasonRows,
    },
    repurchase: {
      ordersPerCustomer: [
        { bucket: '1 pedido', customers: Math.round(92534 * mult) },
        { bucket: '2 pedidos', customers: Math.round(2651 * mult) },
        { bucket: '3 pedidos', customers: Math.round(188 * mult) },
        { bucket: '4+ pedidos', customers: Math.round(47 * mult) },
      ],
      byCategory: [
        { category: 'bed_bath_table', rate: 0.042, customers: Math.round(9400 * mult) },
        { category: 'furniture_decor', rate: 0.038, customers: Math.round(6500 * mult) },
        { category: 'sports_leisure', rate: 0.035, customers: Math.round(7700 * mult) },
        { category: 'health_beauty', rate: 0.033, customers: Math.round(8800 * mult) },
        { category: 'computers_accessories', rate: 0.029, customers: Math.round(6600 * mult) },
        { category: 'housewares', rate: 0.027, customers: Math.round(5800 * mult) },
        { category: 'watches_gifts', rate: 0.025, customers: Math.round(5600 * mult) },
        { category: 'telephony', rate: 0.022, customers: Math.round(4100 * mult) },
      ],
    },
    rfmSegments: BASE_RFM.map((r) => ({
      ...r,
      customers: Math.round(r.customers * mult),
      revenue: Math.round(r.revenue * mult),
    })),
  };
}

export function logistics(filters: Filters): LogisticsData {
  const mult = scaleMultiplier(filters);
  const months = filterMonths(filters);

  const kpis = {
    delayRate: 0.0787,
    avgDelayDays: 9.55,
    sellersWithDelayRate: 0.4498,
    undeliveredOrders: Math.round(2965 * mult),
    avgFreight: 22.82,
    avgDistanceKm: 576.27,
  };

  const previous =
    filters.period === 'all' || filters.period === '2016'
      ? null
      : {
          delayRate: 0.071,
          avgDelayDays: 8.9,
          sellersWithDelayRate: 0.421,
          undeliveredOrders: Math.round(kpis.undeliveredOrders * 0.9),
          avgFreight: 21.9,
          avgDistanceKm: 565.1,
        };

  const byCat = [
    { category: 'office_furniture', orders: 1270, delayRate: 0.165, avgDelayDays: 14.2, avgFreight: 38.4 },
    { category: 'furniture_decor', orders: 6450, delayRate: 0.138, avgDelayDays: 12.1, avgFreight: 28.5 },
    { category: 'bed_bath_table', orders: 9400, delayRate: 0.112, avgDelayDays: 10.4, avgFreight: 22.3 },
    { category: 'telephony', orders: 4190, delayRate: 0.098, avgDelayDays: 9.8, avgFreight: 17.6 },
    { category: 'computers_accessories', orders: 6680, delayRate: 0.089, avgDelayDays: 9.2, avgFreight: 24.1 },
    { category: 'auto', orders: 3890, delayRate: 0.081, avgDelayDays: 8.9, avgFreight: 21.8 },
    { category: 'housewares', orders: 5880, delayRate: 0.079, avgDelayDays: 8.5, avgFreight: 20.9 },
    { category: 'garden_tools', orders: 3510, delayRate: 0.077, avgDelayDays: 8.4, avgFreight: 26.2 },
    { category: 'sports_leisure', orders: 7720, delayRate: 0.072, avgDelayDays: 8.1, avgFreight: 21.4 },
    { category: 'cool_stuff', orders: 3630, delayRate: 0.068, avgDelayDays: 7.9, avgFreight: 23.5 },
    { category: 'toys', orders: 3880, delayRate: 0.064, avgDelayDays: 7.5, avgFreight: 19.8 },
    { category: 'baby', orders: 2890, delayRate: 0.061, avgDelayDays: 7.4, avgFreight: 22.1 },
    { category: 'health_beauty', orders: 8830, delayRate: 0.058, avgDelayDays: 7.2, avgFreight: 18.9 },
    { category: 'watches_gifts', orders: 5620, delayRate: 0.054, avgDelayDays: 7.1, avgFreight: 18.2 },
    { category: 'stationery', orders: 2310, delayRate: 0.051, avgDelayDays: 6.9, avgFreight: 17.8 },
    { category: 'perfumery', orders: 3160, delayRate: 0.048, avgDelayDays: 6.8, avgFreight: 17.2 },
    { category: 'pet_shop', orders: 1940, delayRate: 0.045, avgDelayDays: 6.5, avgFreight: 18.5 },
  ];

  return {
    kpis,
    previous,
    monthlyDelay: months.map((m) => ({
      month: m.month,
      delayRate: m.delayRate,
    })),
    delayByState: filters.state
      ? BASE_DELAY_BY_STATE.filter((s) => s.state === filters.state)
      : BASE_DELAY_BY_STATE,
    freightByState: [
      { state: 'RR', avgFreight: 43.2 },
      { state: 'AP', avgFreight: 39.5 },
      { state: 'AM', avgFreight: 38.1 },
      { state: 'AL', avgFreight: 35.4 },
      { state: 'PA', avgFreight: 34.8 },
      { state: 'MA', avgFreight: 33.9 },
      { state: 'CE', avgFreight: 32.7 },
      { state: 'PI', avgFreight: 32.1 },
      { state: 'RN', avgFreight: 31.8 },
      { state: 'PB', avgFreight: 31.2 },
      { state: 'SE', avgFreight: 30.5 },
      { state: 'AC', avgFreight: 30.2 },
      { state: 'BA', avgFreight: 27.6 },
      { state: 'PE', avgFreight: 26.9 },
      { state: 'RO', avgFreight: 26.4 },
      { state: 'TO', avgFreight: 25.8 },
      { state: 'MT', avgFreight: 24.9 },
      { state: 'GO', avgFreight: 23.4 },
      { state: 'MS', avgFreight: 22.8 },
      { state: 'DF', avgFreight: 21.5 },
      { state: 'ES', avgFreight: 20.8 },
      { state: 'RS', avgFreight: 20.2 },
      { state: 'SC', avgFreight: 19.8 },
      { state: 'MG', avgFreight: 19.4 },
      { state: 'RJ', avgFreight: 19.1 },
      { state: 'PR', avgFreight: 18.7 },
      { state: 'SP', avgFreight: 15.15 },
    ],
    flowByState: [
      { state: 'SP', purchases: 41746, sales: 70334 },
      { state: 'RJ', purchases: 12852, sales: 4321 },
      { state: 'MG', purchases: 11635, sales: 7890 },
      { state: 'RS', purchases: 5466, sales: 2012 },
      { state: 'PR', purchases: 5045, sales: 5210 },
      { state: 'SC', purchases: 3630, sales: 3420 },
      { state: 'BA', purchases: 3380, sales: 640 },
      { state: 'DF', purchases: 2140, sales: 820 },
      { state: 'ES', purchases: 2060, sales: 510 },
      { state: 'GO', purchases: 2020, sales: 490 },
      { state: 'PE', purchases: 1650, sales: 410 },
      { state: 'CE', purchases: 1340, sales: 280 },
      { state: 'others', purchases: 5740, sales: 2373 },
    ],
    delayByDistance: [
      { band: 'Até 100 km', delayRate: 0.041, orders: 18450 },
      { band: '100 a 500 km', delayRate: 0.058, orders: 32100 },
      { band: '500 a 1.000 km', delayRate: 0.082, orders: 25400 },
      { band: '1.000 a 2.000 km', delayRate: 0.114, orders: 15200 },
      { band: 'Mais de 2.000 km', delayRate: 0.158, orders: 7550 },
    ],
    byCategory: filters.category
      ? byCat.filter((c) => c.category === filters.category)
      : byCat.map((c) => ({ ...c, orders: Math.round(c.orders * mult) })),
    topDelayedSellers: [
      { sellerId: '6560211a19b4f7924c4ff06f30e3373b', state: 'SP', orders: 1850, delayRate: 0.178, avgDelayDays: 12.4 },
      { sellerId: '4a3ca9315b744ce9f4e9374361493884', state: 'SP', orders: 1520, delayRate: 0.154, avgDelayDays: 10.8 },
      { sellerId: '1f50f920176fa81dd99806af293237def', state: 'RJ', orders: 1180, delayRate: 0.141, avgDelayDays: 11.2 },
      { sellerId: 'da8622b1670b4e3a84d32b85ff464abc', state: 'MG', orders: 1040, delayRate: 0.128, avgDelayDays: 9.6 },
      { sellerId: '7c67e1448b00f6e969d365cea6b010ab', state: 'SP', orders: 980, delayRate: 0.119, avgDelayDays: 8.9 },
      { sellerId: 'cc419e0650a3c5ba77189a1882b7556a', state: 'PR', orders: 950, delayRate: 0.105, avgDelayDays: 8.2 },
    ],
  };
}
