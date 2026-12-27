// Respuestas de la API del carrito (docs/contrato-api, sección 7). Montos como string, como viajan.
import type { ProductCard } from './product';

/** La card del catálogo sin `destacado`, que el contrato no incluye acá. */
export type CartProduct = Omit<ProductCard, 'destacado'>;

export interface CartItem {
  /** El de la línea; en el carrito de un visitante, el del producto. */
  id: string;
  producto: CartProduct;
  cantidad: number;
  /** Precio por cantidad, calculado por el backend. */
  subtotal: string;
}

/** El carrito completo, que es lo que devuelve cada endpoint. Solo lo que usa el front: el de un visitante no tiene más. */
export interface Cart {
  /** Ordenados por nombre del producto; los dados de baja no llegan. */
  items: CartItem[];
  total: string;
}
