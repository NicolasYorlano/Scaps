import { create } from 'zustand';
import { api, ApiError, toApiError } from '../lib/api';
import { guestCart, hasGuestItems, mergeGuestCart } from '../lib/guest-cart';
import type { Cart } from '../types/cart';
import { useSessionStore } from './session-store';

// Única fuente de verdad del carrito en el frontend, con sesión o sin ella. Cada
// pedido devuelve el carrito completo, así que cada acción reemplaza el estado con
// la respuesta: acá no se recalcula nada.
//
// Con sesión, el carrito es el de la cuenta. Sin sesión, el del visitante, que vive
// en el navegador (lib/guest-cart) y pasa a la cuenta al ingresar.
//
// Carga y se vacía solo, suscripto al store de sesión (abajo de todo). Las
// pantallas leen, mutan y llaman a load() para reintentar o ponerse al día.

type CartStatus =
  | 'idle' // se está verificando la sesión: no se sabe de quién es
  | 'loading' // primera carga en curso: no hay carrito para mostrar
  | 'ready'
  | 'error'; // falló la primera carga: va el error con Reintentar

/** Respuesta de POST /cart/purchase: lo que se descontó y el carrito, ya vacío. */
type PurchaseResponse = { compra: Cart; carrito: Cart };

/** Lo que cambia en el store cuando un pedido sale bien. */
type CartUpdate = { cart: Cart; accountHadMore?: boolean };

type CartStore = {
  cart: Cart | null;
  status: CartStatus;
  /** El último error de `load()`; las mutaciones lanzan el suyo a quien las llamó. */
  error: ApiError | null;
  /** Cuándo llegó el último carrito, de un GET o de un cambio. */
  syncedAt: number;
  /** Al ingresar, la cuenta tenía más que lo que el visitante veía: las pantallas lo avisan hasta el primer cambio. */
  accountHadMore: boolean;
  /** Pide el carrito. Con uno ya cargado (volver a pedirlo después de un 409)
   * lo deja a la vista mientras llega el nuevo. */
  load: () => Promise<void>;
  /** Suma a la cantidad que ya había. */
  addItem: (productId: string, quantity: number) => Promise<void>;
  /** Reemplaza la cantidad, no suma. */
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  /** POST /cart/purchase, la compra simulada: deja el carrito vacío y devuelve lo que se compró. */
  purchase: () => Promise<Cart>;
  /** Para las pantallas que lo muestran: lo vuelve a pedir si la copia tiene más de `maxAge` ms. */
  refresh: (maxAge?: number) => void;
  /** Se vacía, para el dueño que sigue. */
  reset: () => void;
};

// reset() cambia de sesión: lo que esté viajando de la anterior se descarta,
// así el carrito del usuario que cerró sesión no le aparece al siguiente.
let session = 0;
// Los pedidos van de a uno, la carga incluida: cada respuesta trae el carrito
// entero, y dos que se cruzan pueden llegar en otro orden que el del servidor.
let queue: Promise<unknown> = Promise.resolve();
// El GET que está en la fila o viajando: pedirlo de nuevo mientras tanto devuelve ese mismo.
let pendingLoad: Promise<void> | null = null;

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

function isAuthenticated(): boolean {
  return useSessionStore.getState().status === 'authenticated';
}

/** Los cambios del carrito de la cuenta. `guestCart` tiene los mismos, para el del visitante. */
const accountCart = {
  add: (productId: string, quantity: number) =>
    api.post<Cart>('/cart/items', { producto_id: productId, cantidad: quantity }),
  update: (itemId: string, quantity: number) => api.patch<Cart>(`/cart/items/${itemId}`, { cantidad: quantity }),
  remove: (itemId: string) => api.delete<Cart>(`/cart/items/${itemId}`),
};

/** Si quedó algo del visitante, primero pasa a la cuenta: esa respuesta ya trae el carrito. */
async function loadAccountCart(): Promise<CartUpdate> {
  return (await mergeGuestCart()) ?? { cart: await api.get<Cart>('/cart') };
}

async function loadGuestCart(): Promise<CartUpdate> {
  return { cart: await guestCart.load() };
}

export const useCartStore = create<CartStore>((set, get) => {
  /** Corre un pedido que devuelve el carrito y aplica la respuesta. Devuelve el error, o null. */
  async function run(request: () => Promise<CartUpdate>): Promise<ApiError | null> {
    const ownSession = session;

    try {
      const update = await request();
      if (ownSession === session) {
        set({ ...update, status: 'ready', error: null, syncedAt: Date.now() });
      }
      return null;
    } catch (error) {
      const apiError = toApiError(error);
      // 401: el token venció. Se descarta la sesión y la suscripción vacía el carrito.
      if (apiError.status === 401 && ownSession === session) {
        useSessionStore.getState().expireSession();
      }
      return apiError;
    }
  }

  function mutate(request: (source: typeof accountCart) => Promise<Cart>): Promise<void> {
    const ownSession = session;
    const source = isAuthenticated() ? accountCart : guestCart;

    return enqueue(async () => {
      // Cerró sesión mientras esperaba su turno: ya no se manda.
      // Rechaza, para que quien la pidió no la dé por hecha.
      // El cambio de un visitante que ingresó sí sigue: pasa a la cuenta con el resto.
      if (source === accountCart && ownSession !== session) {
        throw new ApiError(401, ['Tu sesión se cerró. Ingresá de nuevo.']);
      }
      const error = await run(async () => ({ cart: await request(source), accountHadMore: false }));
      // El 409 o el 404 los muestra la pantalla, con el mensaje del backend.
      if (error) throw error;
    });
  }

  return {
    cart: null,
    status: 'idle',
    error: null,
    syncedAt: 0,
    accountHadMore: false,

    load: () => {
      // Todavía no se sabe de quién es: cuando se sepa, lo pide la suscripción.
      if (useSessionStore.getState().status === 'checking') return Promise.resolve();
      // Con la fila única, el que ya está pedido sale después del último cambio: sirve igual.
      if (pendingLoad) return pendingLoad;
      const ownSession = session;
      const request = isAuthenticated() ? loadAccountCart : loadGuestCart;
      if (get().cart === null) set({ status: 'loading', error: null });

      const pending = enqueue(async () => {
        if (ownSession !== session) return;
        const error = await run(request);
        // Cerró sesión (o venció) mientras tanto: el carrito ya quedó vacío.
        if (error === null || ownSession !== session) return;
        // Si ya había un carrito, queda a la vista: el error no lo borra.
        set((s) => ({ error, status: s.cart === null ? 'error' : s.status }));
      });
      pendingLoad = pending;
      void pending.finally(() => {
        if (pendingLoad === pending) pendingLoad = null;
      });
      return pending;
    },

    addItem: (productId, quantity) => mutate((source) => source.add(productId, quantity)),

    updateItem: (itemId, quantity) => mutate((source) => source.update(itemId, quantity)),

    removeItem: (itemId) => mutate((source) => source.remove(itemId)),

    purchase: () => {
      const ownSession = session;

      // En la fila y con el mismo cuidado que mutate().
      return enqueue(async () => {
        if (ownSession !== session) {
          throw new ApiError(401, ['Tu sesión se cerró. Ingresá de nuevo.']);
        }
        // Un solo pedido: run() deja en el store el carrito vacío, y la compra va a quien la pidió.
        const response = api.post<PurchaseResponse>('/cart/purchase');
        const error = await run(async () => ({ cart: (await response).carrito, accountHadMore: false }));
        if (error) throw error;
        return (await response).compra;
      });
    },

    refresh: (maxAge = 0) => {
      // Si al ingresar falló el paso a la cuenta, a la copia le falta lo del visitante: no sirve aunque sea nueva.
      const incomplete = isAuthenticated() && hasGuestItems();
      if (incomplete || Date.now() - get().syncedAt >= maxAge) void get().load();
    },

    reset: () => {
      session++;
      pendingLoad = null;
      set({ cart: null, status: 'idle', error: null, syncedAt: 0, accountHadMore: false });
    },
  };
});

/** Unidades, no líneas: dos gorras iguales más una distinta son 3. */
function countUnits(cart: Cart | null): number {
  return cart?.items.reduce((units, item) => units + item.cantidad, 0) ?? 0;
}

/** El número del navbar y de la pantalla del carrito. */
export function useCartUnitCount(): number {
  return useCartStore((s) => countUnits(s.cart));
}

/** Para las pantallas: `idle` cuenta como cargando, porque el carrito se pide apenas se sabe de quién es. */
export function useCartStatus(): Exclude<CartStatus, 'idle'> {
  return useCartStore((s) => (s.status === 'idle' ? 'loading' : s.status));
}

/**
 * Se cumple cuando ya se sabe si hay sesión y el carrito terminó de cargar (bien
 * o mal). Un clic que llega antes espera esto en vez de perderse.
 */
export function cartSettled(): Promise<void> {
  const settled = () => {
    const cart = useCartStore.getState().status;
    return useSessionStore.getState().status !== 'checking' && (cart === 'ready' || cart === 'error');
  };
  if (settled()) return Promise.resolve();

  return new Promise((resolve) => {
    const stops: (() => void)[] = [];
    const check = () => {
      if (!settled()) return;
      for (const stop of stops) stop();
      resolve();
    };
    stops.push(useSessionStore.subscribe(check), useCartStore.subscribe(check));
  });
}

/** De quién es el carrito: de un usuario o del visitante. Mientras se verifica la sesión, no se sabe. */
function ownerOf({ status, user }: { status: string; user: { id: string } | null }): string | null {
  return status === 'checking' ? null : (user?.id ?? 'guest');
}

// Cuando cambia de quién es, se vacía y carga el del dueño nuevo. Cubre el arranque
// (hydrate() pone el usuario recién después de que /auth/me confirma el token),
// el login, el registro, el cierre de sesión y el 401 sin tocarlos uno por uno.
// Va a nivel módulo y no en un efecto, así StrictMode no lo duplica.
const unsubscribe = useSessionStore.subscribe((current, previous) => {
  const owner = ownerOf(current);
  if (owner === ownerOf(previous)) return;

  // Lo que dejó viajando una cuenta que se cerró no se espera. Lo de un visitante
  // que ingresa sí: tiene que quedar guardado antes de pasar a la cuenta.
  if (previous.status === 'authenticated') queue = Promise.resolve();

  const cartStore = useCartStore.getState();
  cartStore.reset();
  if (owner !== null) void cartStore.load();
});

// En desarrollo, al guardar este archivo el módulo se evalúa de nuevo: la copia
// vieja suelta su suscripción.
import.meta.hot?.dispose(unsubscribe);
// El primero, si ya se sabe de quién es: sin token guardado, el del visitante.
void useCartStore.getState().load();
