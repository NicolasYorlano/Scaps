// Las reglas de las imágenes de un producto: las comparten el alta y la galería de la edición.
import type { GalleryImage, ProductDetail } from '../types/product';

// El tope del contrato: entre 1 y 10 imágenes por producto.
export const MAX_IMAGES = 10;
// El tope del backend para el texto alternativo.
export const MAX_ALT_LENGTH = 150;

/** El texto alternativo es obligatorio: lo leen los lectores de pantalla. */
export function altError(alt: string): string | null {
  return alt.trim() === '' ? 'Ingresá el texto alternativo' : null;
}

/** La portada; si faltara, la primera de la galería. Sin ninguna, null: la fila no se rompe. */
export function coverImage(product: ProductDetail): GalleryImage | null {
  return product.imagenes.find((image) => image.es_principal) ?? product.imagenes[0] ?? null;
}
