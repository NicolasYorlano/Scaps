import type { Cart, CartItem } from '@/types/cart';

/** La línea del carrito de un producto, si está. */
export function findCartItem(productId: string, cart: Cart | null): CartItem | undefined {
  return cart?.items.find((item) => item.producto.id === productId);
}

/**
 * Unidades de un producto que todavía se pueden agregar: el stock menos las que
 * ya están en el carrito. Es el tope del botón Agregar al carrito, en la ficha
 * y en las cards del catálogo.
 *
 * El POST suma a lo que ya había: con el stock solo como tope, quien tiene 3 de
 * 5 podría pedir 5 y se comería un 409. Da 0 o menos cuando ya están todas (o
 * cuando el admin bajó el stock por debajo de lo que hay en el carrito).
 */
export function getAvailableToAdd(product: { id: string; stock: number }, cart: Cart | null): number {
  return product.stock - (findCartItem(product.id, cart)?.cantidad ?? 0);
}

/**
 * La línea pide más unidades de las que hay: el admin bajó el stock después de
 * que se agregó. También con el stock en 0 (la línea queda en Sin stock).
 *
 * La usan la pantalla del carrito, para avisar en la línea, y Finalizar compra,
 * que no deja seguir mientras alguna se pase.
 */
export function exceedsStock(item: CartItem): boolean {
  return item.cantidad > item.producto.stock;
}

/** El producto se quedó sin stock: la línea no tiene cantidad que ajustar, solo se puede quitar. */
export function isSoldOut(item: CartItem): boolean {
  return item.producto.stock <= 0;
}

/**
 * El carrito se puede cerrar: tiene algo y ninguna línea se pasa del stock.
 * Con esto Finalizar compra se habilita, y /pedido decide si se muestra o
 * manda de vuelta al carrito.
 */
export function isCheckoutReady(cart: Cart): boolean {
  return cart.items.length > 0 && !cart.items.some(exceedsStock);
}

/** Qué falta para poder finalizar, según qué líneas se pasan del stock. */
export function checkoutReason(items: CartItem[]): string | null {
  const soldOut = items.some(isSoldOut);
  const over = items.some((item) => !isSoldOut(item) && exceedsStock(item));
  if (soldOut && over) return 'Ajustá las cantidades marcadas y quitá los productos sin stock para continuar.';
  if (soldOut) return 'Quitá los productos sin stock para continuar.';
  if (over) return 'Ajustá las cantidades marcadas para continuar.';
  return null;
}

// Al quitar una línea, el foco pasa al nombre de la que sigue o, si no queda ninguna, al título del
// carrito vacío. Lo mueve useLineChanges, y los ids los ponen CartLine y EmptyCart.
export const EMPTY_CART_TITLE_ID = 'cart-empty-title';

export function cartLineNameId(itemId: string): string {
  return `cart-line-${itemId}`;
}
