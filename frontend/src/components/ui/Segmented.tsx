import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Props<T extends string> {
  value: T;
  options: { value: T; label: string; title?: string }[];
  onChange: (v: T) => void;
  /** Hover/foco numa opção: usado para pré-carregar os dados dela */
  onPreview?: (v: T) => void;
  label: string;
  /** quiet = seleção neutra (troca de métrica dentro de um gráfico) */
  tone?: 'brand' | 'quiet';
}

interface Slot {
  left: number;
  width: number;
}

/**
 * Controle segmentado com marcador que desliza até a opção escolhida.
 * O marcador anda por transform (CSS, roda no compositor), então segue liso
 * mesmo enquanto a página renderiza os dados do novo filtro.
 */
export function Segmented<T extends string>({ value, options, onChange, onPreview, label, tone = 'brand' }: Props<T>) {
  // O marcador anda no clique; o valor real chega quando a nova renderização termina
  const [shown, setShown] = useState(value);
  useEffect(() => setShown(value), [value]);

  const wrap = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState<Slot[]>([]);

  // Mede as posições dos botões na montagem e quando o tamanho muda (nunca na troca)
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () =>
      setSlots([...el.querySelectorAll('button')].map((b) => ({ left: b.offsetLeft, width: b.offsetWidth })));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [options.length]);

  const index = options.findIndex((o) => o.value === shown);
  const slot = slots[index];

  return (
    <div ref={wrap} className={`segmented${tone === 'quiet' ? ' segmented--quiet' : ''}`} role="group" aria-label={label}>
      {slot && (
        <span
          className="segmented__thumb"
          aria-hidden="true"
          style={{ width: slot.width, transform: `translateX(${slot.left}px)` }}
        />
      )}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === shown}
          title={o.title}
          onClick={() => {
            setShown(o.value);
            onChange(o.value);
          }}
          onMouseEnter={() => onPreview?.(o.value)}
          onFocus={() => onPreview?.(o.value)}
        >
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
