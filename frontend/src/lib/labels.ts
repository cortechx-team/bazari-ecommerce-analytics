// Rótulos amigáveis para valores que chegam crus da API (category_name em
// inglês vindo da dim_bazari__products, payment_type etc.).

const CATEGORY_LABELS: Record<string, string> = {
  health_beauty: 'Beleza e saúde',
  watches_gifts: 'Relógios e presentes',
  bed_bath_table: 'Cama, mesa e banho',
  sports_leisure: 'Esporte e lazer',
  computers_accessories: 'Informática e acessórios',
  furniture_decor: 'Móveis e decoração',
  cool_stuff: 'Artigos legais',
  housewares: 'Utilidades domésticas',
  auto: 'Automotivo',
  garden_tools: 'Ferramentas de jardim',
  toys: 'Brinquedos',
  baby: 'Bebês',
  perfumery: 'Perfumaria',
  telephony: 'Telefonia',
  office_furniture: 'Móveis de escritório',
  stationery: 'Papelaria',
  pet_shop: 'Pet shop',
  electronics: 'Eletrônicos',
  consoles_games: 'Consoles e games',
  fashion_bags_accessories: 'Bolsas e acessórios',
  home_appliances: 'Eletrodomésticos',
  luggage_accessories: 'Malas e acessórios',
  musical_instruments: 'Instrumentos musicais',
  home_comfort_2: 'Conforto do lar 2',
  home_confort: 'Conforto do lar',
  furniture_mattress_and_upholstery: 'Colchões e estofados',
  audio: 'Áudio',
  fashion_underwear_beach: 'Moda praia e íntima',
  books_technical: 'Livros técnicos',
  christmas_supplies: 'Artigos de Natal',
  food: 'Alimentos',
  unknown: 'Sem categoria',
  others: 'Outros',
};

export function categoryLabel(key: string): string {
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  const text = key.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const PAYMENT_LABELS: Record<string, string> = {
  credit_card: 'Cartão de crédito',
  boleto: 'Boleto',
  voucher: 'Voucher',
  debit_card: 'Cartão de débito',
  not_defined: 'Não definido',
  unknown: 'Não definido',
};

export function paymentLabel(key: string): string {
  return PAYMENT_LABELS[key] ?? key;
}

export const STATES: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará',
  DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão',
  MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará',
  PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima',
  SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};

export function stateLabel(uf: string): string {
  return STATES[uf] ?? uf;
}

const FEATURE_LABELS: Record<string, string> = {
  prazo_prometido_dias: 'Prazo prometido',
  seller_state: 'Estado do vendedor',
  mes_compra: 'Mês da compra',
  n_items: 'Nº de itens',
  taxa_atraso_vendedor: 'Histórico de atraso do vendedor',
  category_name: 'Categoria',
  dia_semana: 'Dia da semana',
  distance_km_amount: 'Distância',
  total_weight_g: 'Peso',
  customer_state: 'Estado do cliente',
  total_volume_cm3: 'Volume',
  frete_por_km: 'Frete por km',
  mesmo_estado: 'Vendedor e cliente no mesmo estado',
  total_freight_amount: 'Valor do frete',
};

/** Nome amigável das variáveis do modelo de atraso. */
export function featureLabel(key: string): string {
  return FEATURE_LABELS[key] ?? key;
}
