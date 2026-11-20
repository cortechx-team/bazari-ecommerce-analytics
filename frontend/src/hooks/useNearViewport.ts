import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const MARGIN = 400;

/**
 * true quando o elemento está na tela ou a até 400 px dela, e continua true depois.
 * A checagem inicial roda antes da primeira pintura, então o que já está visível
 * aparece de primeira; o resto só monta quando a rolagem se aproxima.
 */
export function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight + MARGIN && r.bottom > -MARGIN) setNear(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: `${MARGIN}px 0px` },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return [ref, near] as const;
}
