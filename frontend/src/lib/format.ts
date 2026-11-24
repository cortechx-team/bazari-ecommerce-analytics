// Formatos em português (guia de identidade, seção 4):
// R$ 1.234,56 · 8,1% · 12/10/2018 · valores grandes abreviados (R$ 1,2 mi).

/** Espaço não separável: "R$" e "mi" nunca quebram longe do número. */
const NBSP = '\u00A0';

const nf = (min: number, max: number) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: min, maximumFractionDigits: max });

const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONTHS_LONG = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** 1234.5 -> "1.234,5" */
export function formatNumber(value: number, decimals = 0): string {
  return nf(decimals, decimals).format(value);
}

/** 12700000 -> "12,7 mi" · 98700 -> "98,7 mil" · 950 -> "950" */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${nf(0, 1).format(value / 1_000_000_000)}${NBSP}bi`;
  if (abs >= 1_000_000) return `${nf(0, 1).format(value / 1_000_000)}${NBSP}mi`;
  if (abs >= 1_000) return `${nf(0, 1).format(value / 1_000)}${NBSP}mil`;
  return nf(0, 0).format(value);
}

/** 1234.56 -> "R$ 1.234,56" */
export function formatCurrency(value: number, decimals = 2): string {
  return `R$${NBSP}${nf(decimals, decimals).format(value)}`;
}

/** 12700000 -> "R$ 12,7 mi" */
export function formatCurrencyCompact(value: number): string {
  if (Math.abs(value) < 1_000) return formatCurrency(value);
  return `R$${NBSP}${formatCompact(value)}`;
}

/** Recebe fração (0.0787) -> "7,87%" */
export function formatPercent(fraction: number, decimals = 1): string {
  return `${nf(decimals, decimals).format(fraction * 100)}%`;
}

/** "2017-11" -> "nov/17" */
export function formatMonthShort(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTHS_SHORT[Number(m) - 1]}/${y.slice(2)}`;
}

/** "2017-11" -> "novembro de 2017" */
export function formatMonthLong(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTHS_LONG[Number(m) - 1]} de ${y}`;
}

/** 1..12 -> "jan".."dez" */
export function monthAbbr(month: number): string {
  return MONTHS_SHORT[month - 1];
}

/** ISO -> "12/10/2018 14:05" */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toLocaleDateString('pt-BR');
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${date} ${time}`;
}

/** Primeira letra maiúscula (títulos em caixa de frase). */
export function sentenceCase(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
