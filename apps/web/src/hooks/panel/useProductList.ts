import { useApiQuery } from '@/hooks/useApi';
import { useTabReturn } from '@/hooks/useTabReturn';
import { countApiPath, listApiPath, type AdminList } from '@/lib/panel/admin-list';
import type { Paginated } from '@/types/pagination';
import type { ProductDetail } from '@/types/product';

type ProductPage = Paginated<ProductDetail>;

/** Lo que muestra el listado del panel: los productos, cuántos hay en cada pestaña y el destacado. */
export function useProductList(list: AdminList) {
  const products = useApiQuery<ProductPage>(listApiPath(list));
  const all = useApiQuery<ProductPage>(countApiPath('todos'));
  const restock = useApiQuery<ProductPage>(countApiPath('reponer'));
  const inactive = useApiQuery<ProductPage>(countApiPath('baja'));
  // 404: no hay destacado. Si falla por otro motivo, el aviso no aparece y el listado sigue.
  const featured = useApiQuery<ProductDetail>('/products/featured');

  // Mientras llega otra página, pestaña o búsqueda, queda lo anterior.
  const page = products.data ?? products.previousData;
  const total = page?.meta.total ?? 0;
  const lastPage = Math.max(1, page?.meta.total_pages ?? 1);
  // Una URL vieja, o la última fila de la página que se fue.
  const outOfRange = products.data !== null && total > 0 && list.page > lastPage;

  /** Todo lo que muestra la pantalla, al día y sin vaciarla. */
  async function refresh(): Promise<boolean> {
    const [refreshed] = await Promise.all([
      products.refresh(),
      all.refresh(),
      restock.refresh(),
      inactive.refresh(),
      featured.refresh(),
    ]);
    return refreshed;
  }

  /** Después de un cambio. Si el listado no se pudo releer, se pide de nuevo: mejor el error a la vista que un dato viejo. */
  async function refreshChanged() {
    if (!(await refresh())) products.reload();
  }

  // El stock baja con cada compra: al volver a la pestaña se vuelve a pedir.
  useTabReturn(() => void refresh());

  return {
    page,
    loading: products.loading,
    error: products.error,
    reload: products.reload,
    lastPage,
    outOfRange,
    /** Cuántos hay en cada pestaña; null mientras no se sabe. */
    counts: {
      todos: all.data?.meta.total ?? null,
      reponer: restock.data?.meta.total ?? null,
      baja: inactive.data?.meta.total ?? null,
    },
    featured,
    refresh,
    refreshChanged,
  };
}
