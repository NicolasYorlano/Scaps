import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Paginated } from '../types/pagination';
import type { ProductDetail } from '../types/product';

// Lo que se espera desde la última tecla antes de buscar.
const DELAY_MS = 400;

/** Los productos con ese nombre adentro del suyo. Vacío mientras se escribe, o si no se pudo buscar: es solo para avisar. */
export function useNameMatches(name: string): ProductDetail[] {
  const [result, setResult] = useState<{ name: string; products: ProductDetail[] }>({ name: '', products: [] });

  useEffect(() => {
    if (name === '') return;
    let active = true;
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ q: name, limit: '50' });
      api.get<Paginated<ProductDetail>>(`/admin/products?${query.toString()}`).then(
        ({ data }) => {
          if (active) setResult({ name, products: data });
        },
        () => {},
      );
    }, DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [name]);

  return result.name === name ? result.products : [];
}
