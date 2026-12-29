import { useEffect, useState } from 'react';

/**
 * Si, bajando por la página, ya se llegó a un elemento o se lo pasó. `ref` va en ese elemento;
 * hasta medirlo se asume que sí.
 */
export function useReached() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [reached, setReached] = useState(true);

  useEffect(() => {
    if (!node) return;
    // El margen estira la pantalla hacia arriba: cuenta como alcanzado también cuando quedó atrás.
    const observer = new IntersectionObserver(
      (entries) => {
        // Si llegan varios avisos juntos, vale el último.
        setReached(entries[entries.length - 1].isIntersecting);
      },
      { rootMargin: '100000px 0px 0px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return { ref: setNode, reached };
}
