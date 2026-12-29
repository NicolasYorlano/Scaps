import { useEffect } from 'react';

/** El título de la pestaña mientras la pantalla está abierta. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} | Scaps`;
    return () => {
      document.title = 'Scaps';
    };
  }, [title]);
}
