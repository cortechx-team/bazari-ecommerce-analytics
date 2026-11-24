// Resultados agregados dos modelos de ML (dataset `ml` do BigQuery).
// São fotos fixas do modelo: não mudam com período, estado ou categoria.

import type { DelayModel, DelayRisk, LtvSegment } from './types';

interface LtvSegmentRow {
  rfm_segment: string;
  clientes: number;
  pct_base: number;
  pct_receita: number;
  taxa_retorno: number;
  ltv_6m_por_cliente: number;
  valor_futuro_6m_segmento: number;
  frase: string;
  acao: string;
  uplift_premissa: number;
  impacto_estimado_brl: number;
  data_referencia: string;
}

interface FeatureImportanceRow {
  feature_rank: number;
  feature: string;
  queda_roc_auc: number;
}

interface RiskRow {
  tipo_agrupamento: 'estado' | 'categoria';
  grupo: string;
  pedidos: number;
  atrasos_observados: number;
  taxa_atraso_observada: number;
  pct_pedidos_com_alerta: number;
  precisao_alertas: number | null;
  volume_suficiente: boolean;
  limiar_decisao: number;
}

export interface ModelsSnapshot {
  customer_segments_ltv: LtvSegmentRow[];
  delay_feature_importance: FeatureImportanceRow[];
  delay_risk_by_region: RiskRow[];
}

export function ltvSegments(models: ModelsSnapshot | undefined): LtvSegment[] {
  return (models?.customer_segments_ltv ?? [])
    .map((row) => ({
      segment: row.rfm_segment,
      customers: row.clientes,
      shareOfCustomers: row.pct_base,
      shareOfRevenue: row.pct_receita,
      returnRate: row.taxa_retorno,
      ltv6mPerCustomer: row.ltv_6m_por_cliente,
      futureValue6m: row.valor_futuro_6m_segmento,
      summary: row.frase,
      action: row.acao,
      upliftAssumption: row.uplift_premissa,
      estimatedImpact: row.impacto_estimado_brl,
      referenceDate: row.data_referencia,
    }))
    .sort((a, b) => b.estimatedImpact - a.estimatedImpact);
}

function riskFor(rows: RiskRow[], kind: RiskRow['tipo_agrupamento']): DelayRisk[] {
  return rows
    .filter((row) => row.tipo_agrupamento === kind && row.volume_suficiente)
    .map((row) => ({
      group: row.grupo,
      orders: row.pedidos,
      observedDelayRate: row.taxa_atraso_observada,
      alertShare: row.pct_pedidos_com_alerta,
      alertPrecision: row.precisao_alertas ?? 0,
    }))
    .sort((a, b) => b.alertShare - a.alertShare);
}

export function delayModel(models: ModelsSnapshot | undefined): DelayModel | null {
  const risk = models?.delay_risk_by_region ?? [];
  const drivers = models?.delay_feature_importance ?? [];
  if (!risk.length || !drivers.length) return null;
  return {
    threshold: risk[0].limiar_decisao,
    drivers: drivers
      .map((row) => ({ feature: row.feature, rank: row.feature_rank, aucDrop: row.queda_roc_auc }))
      .sort((a, b) => a.rank - b.rank),
    riskByState: riskFor(risk, 'estado'),
    riskByCategory: riskFor(risk, 'categoria'),
  };
}
