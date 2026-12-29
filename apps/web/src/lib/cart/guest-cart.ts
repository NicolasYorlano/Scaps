import { api, ApiError, toApiError } from '@/lib/api';
import { exceedsStock, findCartItem } from './cart';
import type { Cart, CartItem } from '@/types/cart';

// El carrito de quien no ingresó. El navegador guarda solo qué productos y cuántas unidades:
// los precios, el stock y las cuentas los pone la API en cada pedido (POST /cart/quote).
//
// Contesta igual que los endpoints con sesión: el carrito completo, o el mismo 404 o 409.
// Así ni el store ni las pantallas distinguen un carrito del otro.

const STORAGE_KEY = 'scaps_guest_cart';

/** Unidades por id de producto. */
type Lines = Record<string, number>;

const EMPTY: Cart = { items: [], total: '0.00' };

function read(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

function parse(saved: string | null): Lines {
  try {
    const lines: unknown = JSON.parse(saved ?? '{}');
    return typeof lines === 'object' && lines !== null ? (lines as Lines) : {};
  } catch {
    return {}; // lo guardado está roto
  }
}

function save(lines: Lines): void {
  if (Object.keys(lines).length === 0) localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
}

/** El body de /cart/quote y de /cart/merge. */
function toBody(lines: Lines) {
  return { items: Object.entries(lines).map(([producto_id, cantidad]) => ({ producto_id, cantidad })) };
}

async function quote(lines: Lines): Promise<Cart> {
  if (Object.keys(lines).length === 0) return EMPTY;

  const { items, total } = await api.post<{ items: Omit<CartItem, 'id'>[]; total: string }>('/cart/quote', toBody(lines));
  // Sin fila en la base no hay id de línea: el del producto alcanza, porque no se repite.
  return { items: items.map((item) => ({ id: item.producto.id, ...item })), total };
}

/**
 * Le pide a la API cómo quedaría el carrito y, si el cambio vale, lo guarda. Si mientras tanto otra
 * pestaña guardó algo (con el servidor dormido son hasta un minuto), lo rehace sobre lo nuevo.
 */
async function change(edit: (lines: Lines) => Lines, validate: (cart: Cart) => void = () => {}): Promise<Cart> {
  for (;;) {
    const before = read();
    const lines = edit(parse(before));
    const cart = await quote(lines);
    validate(cart);
    if (read() === before) {
      save(lines);
      return cart;
    }
  }
}

function itemNotFound(): ApiError {
  return new ApiError(404, ['Ese producto ya no está en tu carrito']);
}

function requireLine(lines: Lines, itemId: string): void {
  if (!(itemId in lines)) throw itemNotFound();
}

/** Lo que con sesión valida la API: que el producto siga a la venta y que alcance el stock. */
function requireStock(productId: string, cart: Cart, missing: ApiError): void {
  const item = findCartItem(productId, cart);
  if (!item) throw missing;
  if (exceedsStock(item)) throw new ApiError(409, [`No hay unidades suficientes de ${item.producto.nombre}`]);
}

export const guestCart = {
  load: async (): Promise<Cart> => {
    const saved = read();
    try {
      return await quote(parse(saved));
    } catch (error) {
      // 400: lo guardado no es un carrito. Se descarta: si no, la pantalla quedaría siempre en el error.
      if (toApiError(error).status !== 400) throw error;
      if (read() === saved) save({});
      return EMPTY;
    }
  },

  /** Suma a la cantidad que ya había. */
  add: (productId: string, quantity: number) =>
    change(
      (lines) => ({ ...lines, [productId]: (lines[productId] ?? 0) + quantity }),
      (cart) => requireStock(productId, cart, new ApiError(404, ['Producto no encontrado'])),
    ),

  /** Reemplaza la cantidad, no suma. */
  update: (itemId: string, quantity: number) =>
    change(
      (lines) => {
        requireLine(lines, itemId);
        return { ...lines, [itemId]: quantity };
      },
      (cart) => requireStock(itemId, cart, itemNotFound()),
    ),

  remove: (itemId: string) =>
    change((lines) => {
      requireLine(lines, itemId);
      const rest = { ...lines };
      delete rest[itemId];
      return rest;
    }),
};

export function hasGuestItems(): boolean {
  return Object.keys(parse(read())).length > 0;
}

/**
 * Al ingresar: pasa a la cuenta lo que quedó del visitante. Se borra del navegador recién cuando la
 * API confirma: si se corta a la mitad se reintenta, y repetirlo no duplica. Da null si no había nada.
 */
export async function mergeGuestCart(): Promise<{ cart: Cart; accountHadMore: boolean } | null> {
  let merged: { cart: Cart; accountHadMore: boolean } | null = null;

  for (;;) {
    const saved = read();
    const lines = parse(saved);
    if (Object.keys(lines).length === 0) return merged;

    try {
      const cart = await api.post<Cart>('/cart/merge', toBody(lines));
      const accountHadMore = cart.items.some((item) => item.cantidad > (lines[item.producto.id] ?? 0));
      merged = { cart, accountHadMore };
    } catch (error) {
      if (toApiError(error).status !== 400) throw error; // 400: está roto, se descarta como en load()
    }

    // Si otra pestaña guardó algo mientras viajaba, eso también pasa.
    if (read() === saved) save({});
  }
}
