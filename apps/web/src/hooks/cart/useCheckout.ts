import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { isCheckoutReady } from '@/lib/cart/cart';
import { useCartStore } from '@/stores/cart-store';

/**
 * Finalizar compra: espera los cambios que estén viajando (el `settle` de useLineChanges), pide el
 * carrito de nuevo y pasa a /pedido. `finishing`: ya se tocó y todavía está en eso.
 */
export function useCheckout(settle: () => Promise<boolean>) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [finishing, setFinishing] = useState(false);
  // Si la pantalla sigue abierta: se lee después de esperar.
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function checkout() {
    if (finishing) return;
    setFinishing(true);
    // Con cambios viajando, espera: /pedido tiene que mostrar el carrito como quedó.
    const settled = await settle();
    // Antes de pasar se vuelve a pedir: el stock o un precio pudieron cambiar por otro lado.
    if (settled) await useCartStore.getState().load();
    // Mientras esperaba, la persona se fue a otra pantalla: no se la saca de ahí.
    // La dirección se mira aparte: cambia al instante, y en un celular lento esta pantalla tarda en cerrarse.
    if (!mounted.current || window.location.pathname !== pathname) return;
    setFinishing(false);
    const { cart, error } = useCartStore.getState();
    // Si algún cambio falló, se queda acá: el aviso de la línea dice qué pasó.
    // Igual si falló el pedido de recién: su aviso va arriba de la lista.
    if (settled && error === null && cart && isCheckoutReady(cart)) void navigate('/pedido');
  }

  return { finishing, checkout };
}
