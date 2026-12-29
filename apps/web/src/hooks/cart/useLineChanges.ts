import { useEffect, useRef, useState } from 'react';
import { sentence, toApiError } from '@/lib/api';
import { cartLineNameId, EMPTY_CART_TITLE_ID, exceedsStock } from '@/lib/cart/cart';
import { formatPrice } from '@/lib/format';
import { focusField } from '@/lib/forms';
import { useCartStore } from '@/stores/cart-store';
import type { CartItem } from '@/types/cart';

// Hasta cuánto después del primero un clic cuenta como el segundo de un doble clic.
const DOUBLE_CLICK_MS = 500;

/** El aviso del último pedido que falló, en la línea que lo pidió. */
export type LineFailure = { itemId: string; message: string };

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  const rest = { ...record };
  delete rest[key];
  return rest;
}

/**
 * Cambios de cantidad y quitar. El selector muestra enseguida lo elegido (`drafts`): el primer toque sale
 * al momento y los que llegan mientras viaja se juntan en un solo PATCH con el último valor.
 */
export function useLineChanges() {
  // La cantidad elegida y todavía sin confirmar, por línea.
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  const [removing, setRemoving] = useState<Record<string, true>>({});
  const [failure, setFailure] = useState<LineFailure | null>(null);
  // Lo que oye un lector de pantalla después de cada cambio.
  const [announcement, setAnnouncement] = useState('');
  // Lo último pedido por línea y lo que está viajando: los leen respuestas que llegan más tarde.
  const wanted = useRef(new Map<string, number>());
  const inFlight = useRef(new Map<string, Promise<boolean>>());
  // La línea que se está quitando y en qué lugar estaba: al irse, el foco pasa a la que queda en ese lugar.
  // También la que desaparece por un 404 en un cambio de cantidad.
  const leaving = useRef<{ itemId: string; index: number } | null>(null);
  // El último Quitar que se tocó: en qué lugar y cuándo.
  const lastRemoval = useRef<{ index: number; at: number } | null>(null);
  const cart = useCartStore((s) => s.cart);

  useEffect(() => {
    const target = leaving.current;
    if (!target || !cart || cart.items.some((item) => item.id === target.itemId)) return;
    leaving.current = null;
    // Solo si el foco se perdió con el botón que desapareció: si la persona ya siguió con otra cosa, no se lo saca.
    const active = document.activeElement;
    if (active !== null && active !== document.body) return;
    const next = cart.items[Math.min(target.index, cart.items.length - 1)];
    focusField(next ? cartLineNameId(next.id) : EMPTY_CART_TITLE_ID);
  }, [cart]);

  function announce(done: string) {
    const total = useCartStore.getState().cart?.total;
    setAnnouncement(total ? `${done} Total: ${formatPrice(total)}.` : done);
  }

  async function fail(item: CartItem, index: number, error: unknown) {
    const apiError = toApiError(error);
    // 401: el store ya cerró la sesión; RequireAuth manda al login y, al ingresar, vuelve acá.
    if (apiError.status === 401) return;

    // 409 o 404: el carrito cambió por otro lado (el admin bajó el stock, se quitó desde otra
    // pestaña). El aviso es el del backend, y el carrito se vuelve a pedir para quedar al día.
    if (apiError.status === 409 || apiError.status === 404) {
      // Con un 404 la línea igual se va al recargar: el foco pasa a la siguiente, como al quitarla.
      if (apiError.status === 404) leaving.current = { itemId: item.id, index };
      await useCartStore.getState().load();
      const line = useCartStore.getState().cart?.items.find((it) => it.id === item.id);
      // Ya al día, la línea se pasa del stock y lo dice: mostrar también el del backend lo repite.
      if (line && exceedsStock(line)) {
        setAnnouncement(sentence(apiError.message));
        return;
      }
    }
    setFailure({ itemId: item.id, message: apiError.message });
  }

  async function send(item: CartItem, index: number): Promise<boolean> {
    for (;;) {
      const quantity = wanted.current.get(item.id);
      // La línea se quitó mientras tanto: no queda nada que mandar.
      if (quantity === undefined) return true;

      try {
        await useCartStore.getState().updateItem(item.id, quantity);
      } catch (e) {
        await fail(item, index, e);
        // Lo que se tocó mientras tanto se va con el pedido que falló.
        wanted.current.delete(item.id);
        return false;
      }

      // Sin toques nuevos durante el viaje, quedó confirmado. Si los hubo, sale otro con el último.
      if (wanted.current.get(item.id) === quantity) {
        wanted.current.delete(item.id);
        announce(`Cantidad de ${item.producto.nombre}: ${quantity}.`);
        return true;
      }
    }
  }

  function setQuantity(item: CartItem, index: number, quantity: number) {
    setFailure(null);
    wanted.current.set(item.id, quantity);
    setDrafts((current) => ({ ...current, [item.id]: quantity }));
    // Con uno viajando, este sale cuando aquel vuelva.
    if (inFlight.current.has(item.id)) return;

    const work = send(item, index);
    inFlight.current.set(item.id, work);
    void work.finally(() => {
      inFlight.current.delete(item.id);
      setDrafts((current) => without(current, item.id));
    });
  }

  function remove(item: CartItem, index: number) {
    const key = `remove:${item.id}`;
    if (inFlight.current.has(key)) return;
    // Un doble clic: si la API contestó entre los dos, el segundo cae en la línea que subió a ese lugar.
    const now = Date.now();
    if (lastRemoval.current?.index === index && now - lastRemoval.current.at < DOUBLE_CLICK_MS) return;
    lastRemoval.current = { index, at: now };

    setFailure(null);
    // Un cambio de cantidad que estaba esperando ya no importa.
    wanted.current.delete(item.id);
    setRemoving((current) => ({ ...current, [item.id]: true }));
    leaving.current = { itemId: item.id, index };

    const work = (async () => {
      try {
        await useCartStore.getState().removeItem(item.id);
      } catch (e) {
        if (toApiError(e).status !== 404) {
          leaving.current = null;
          await fail(item, index, e);
          return false;
        }
        // 404: ya no estaba (se quitó desde otra pestaña). Es lo que se quería: alcanza con ponerse al día.
        await useCartStore.getState().load();
      }
      announce(`Quitaste ${item.producto.nombre} del carrito.`);
      return true;
    })();
    inFlight.current.set(key, work);
    void work.finally(() => {
      inFlight.current.delete(key);
      setRemoving((current) => without(current, item.id));
    });
  }

  /** Espera a que termine todo lo que está viajando. Devuelve si salió bien. */
  async function settle(): Promise<boolean> {
    let ok = true;
    while (inFlight.current.size > 0) {
      const results = await Promise.all(inFlight.current.values());
      if (results.includes(false)) ok = false;
    }
    return ok;
  }

  // Hay un cambio viajando: los números todavía no son los finales.
  const updating = Object.keys(drafts).length > 0 || Object.keys(removing).length > 0;

  return { drafts, removing, updating, failure, announcement, setQuantity, remove, settle };
}
