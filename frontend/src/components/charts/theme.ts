// Cores da identidade em hex para uso dentro do SVG dos gráficos
// (espelham src/styles/tokens.css).

export const C = {
  petrol: '#204D52',
  coral: '#E9734F',
  ink: '#1E1D1B',
  ink2: '#5F5E5A',
  line: '#DAD7CF',
  neutral: '#9A978E',
  ticket: '#5B8E94',
  page: '#F4F3EF',
  card: '#FFFFFF',
  alertSoft: '#FBE3DA',
} as const;

/** Paleta categórica — máximo 6 séries, sempre nesta ordem. */
export const CATEGORICAL = ['#204D52', '#E9734F', '#5B8E94', '#E3A93B', '#7A5C8E', '#8A9BA3'];

/** Escala sequencial (menor -> maior). */
export const SEQUENTIAL = ['#E3EEEE', '#B5D1D3', '#7FAFB3', '#4C8087', '#204D52'];

/** Escala de atraso: coral claro -> coral (atraso nunca parece "bom"). */
export const ALERT_SCALE = ['#FBE3DA', '#E9734F'];

export const AXIS_TICK = { fill: C.ink2, fontSize: 11, fontFamily: 'Montserrat, sans-serif' };

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Interpola numa escala de cores (t entre 0 e 1). */
export function scaleColor(stops: readonly string[], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const pos = clamped * (stops.length - 1);
  const i = Math.min(Math.floor(pos), stops.length - 2);
  const f = pos - i;
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  const mix = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}
