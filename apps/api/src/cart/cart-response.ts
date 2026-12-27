import { Prisma } from '@prisma/client';
import { toMoney } from '../common/money';
import { PUBLIC_WHERE } from '../products/product-filters';
import { CARD_SELECT, toProductCard, type ProductCardResponse } from '../products/product-response';

// Las líneas de un producto dado de baja no se traen. El orden es fijo: sin
// él, la línea que cambia de cantidad saltaría de lugar.
export const CART_SELECT = {
  id: true,
  actualizado_en: true,
  items: {
    where: { producto: PUBLIC_WHERE },
    orderBy: [{ producto: { nombre: 'asc' } }, { id: 'asc' }],
    select: {
      id: true,
      cantidad: true,
      producto: { select: CARD_SELECT },
    },
  },
} satisfies Prisma.CarritoSelect;

// Prisma.CarritoGetPayload: Es un tipo de utilidad proporcionado por Prisma. Su función es 
// calcular la "forma" (el objeto resultante o payload) de una consulta a la tabla Carrito.
type CartRow = Prisma.CarritoGetPayload<{ select: typeof CART_SELECT }>;
type CartLineRow = Pick<CartRow['items'][number], 'producto' | 'cantidad'>;

// La card del catálogo sin `destacado`, que el contrato no incluye acá.
export type CartProductResponse = Omit<ProductCardResponse, 'destacado'>;

export interface CartLineResponse {
  producto: CartProductResponse;
  cantidad: number;
  subtotal: string;
}

export interface CartItemResponse extends CartLineResponse {
  id: string;
}

// El carrito de un visitante: sin ids ni fecha, porque no está guardado.
export interface CartQuoteResponse {
  items: CartLineResponse[];
  total: string;
}

export interface CartResponse {
  id: string;
  items: CartItemResponse[];
  total: string;
  actualizado_en: Date;
}

// La compra simulada: lo que se descontó y el carrito, ya vacío.
export interface PurchaseResponse {
  compra: CartResponse;
  carrito: CartResponse;
}

// El precio se lee del producto en cada respuesta. Las cuentas van en Decimal:
// ningún monto pasa por un float.
export function toQuote(rows: CartLineRow[]): CartQuoteResponse {
  let total = new Prisma.Decimal(0);

  const items = rows.map(({ producto, cantidad }): CartLineResponse => {
    const subtotal = producto.precio.mul(cantidad);
    total = total.add(subtotal);

    return { producto: toCartProduct(producto), cantidad, subtotal: toMoney(subtotal) };
  });

  return { items, total: toMoney(total) };
}

export function toCart(row: CartRow): CartResponse {
  const { items, total } = toQuote(row.items);

  return {
    id: row.id,
    items: items.map((item, index) => ({ id: row.items[index].id, ...item })),
    total,
    actualizado_en: row.actualizado_en,
  };
}

function toCartProduct(row: CartLineRow['producto']): CartProductResponse {
  const card = toProductCard(row);

  return {
    id: card.id,
    nombre: card.nombre,
    slug: card.slug,
    precio: card.precio,
    imagen_principal: card.imagen_principal,
    stock: card.stock,
  };
}
