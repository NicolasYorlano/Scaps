import { api, sentence, toApiError } from '@/lib/api';
import { useToastStore } from '@/stores/toast-store';
import type { ProductDetail } from '@/types/product';

/**
 * Vuelve a poner un producto a la venta, sin preguntar, y avisa cómo salió. `onChanged` pone la pantalla al día
 * antes del aviso; `onFailed`, si no se pudo.
 */
export async function reactivateProduct(product: ProductDetail, onChanged: () => Promise<unknown>, onFailed?: () => void): Promise<void> {
  const { show } = useToastStore.getState();
  try {
    await api.patch(`/products/${product.id}`, { activo: true });
    await onChanged();
    show({ message: `${product.nombre} volvió a estar a la venta` });
  } catch (error) {
    onFailed?.();
    show({ message: `No pudimos poner a la venta ${product.nombre}. ${sentence(toApiError(error).message)}`, error: true });
  }
}
