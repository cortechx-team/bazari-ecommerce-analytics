// Logotipo oficial, extraído do relatório do Looker (fundo removido, desenho intacto).
// bazari-logo.png = símbolo + nome; bazari-mark.png = só o símbolo (barra recolhida).

export function Logo({ compact = false }: { compact?: boolean }) {
  return compact ? (
    <img className="sidebar__mark" src="/bazari-mark.png" alt="Bazari" width={34} height={34} />
  ) : (
    <img src="/bazari-logo.png" alt="Bazari" width={127} height={38} />
  );
}

/** Hexágono do logotipo, usado como marcador (título da página, resposta, segmento em alerta). */
export function Hexagon({ size = 12, color = 'var(--petrol)', title }: { size?: number; color?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <polygon points="12,1.5 21.1,6.75 21.1,17.25 12,22.5 2.9,17.25 2.9,6.75" fill={color} />
    </svg>
  );
}
