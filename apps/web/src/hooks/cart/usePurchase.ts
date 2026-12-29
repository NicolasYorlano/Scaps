import { useState } from 'react';
import { toApiError } from '@/lib/api';
import { useCartStore } from '@/stores/cart-store';
import type { Cart } from '@/types/cart';

/** La compra simulada: el carrito que está viajando, lo que devolvió el servidor y, si falló, el motivo. */
export function usePurchase() {
  const [sending, setSending] = useState<Cart | null>(null);
  const [purchase, setPurchase] = useState<Cart | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  async function simulate(cart: Cart) {
    if (sending !== null) return;
    setSending(cart);
    setPurchaseError(null);
    try {
      setPurchase(await useCartStore.getState().purchase());
    } catch (e) {
      const error = toApiError(e);
      // 401: el store ya cerró la sesión; RequireAuth manda al login y, al ingresar, vuelve acá.
      if (error.status === 401) return;
      // 409 o 400: el carrito cambió por otro lado. Con el carrito al día decide la pantalla:
      // si ya no sirve, vuelve al carrito, que dice qué ajustar.
      if (error.status === 409 || error.status === 400) await useCartStore.getState().load();
      setPurchaseError(error.message);
    } finally {
      setSending(null);
    }
  }

  return { sending, purchase, purchaseError, simulate };
}
