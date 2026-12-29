// El alta de un producto, una sola vez. Si se corta la conexión, la API pudo haberlo creado igual: por eso la ruta
// sale de acá, que la base no deja repetir, y al que ya está creado se lo reconoce por su modelo.
import { api, sentence, toApiError } from '@/lib/api';
import { syncGallery } from './gallery-sync';
import { SaveStopped } from './save-stopped';
import type { Gallery } from './product-images';
import type { Paginated } from '@/types/pagination';
import type { ProductDetail } from '@/types/product';

export type NewProduct = {
  nombre: string;
  slug: string;
  /** null: sin descripción. */
  descripcion: string | null;
  precio: string;
  stock: number;
  glb_url: string;
  imagenes: { url: string; alt: string; orden: number; es_principal: boolean }[];
};

/** El alta se frenó y el producto pudo quedar creado: se perdió la respuesta y tampoco se pudo mirar. */
export class UnsureError extends SaveStopped {
  constructor(message = 'Se cortó la conexión justo al crearlo.') {
    super(message);
  }
}

// Las reglas del backend (apps/api/src/products/slug.ts).
const MAX_SLUG_LENGTH = 100;
const RESERVED_SLUGS = ['featured'];

/** "Gorra Ñandú Negra" → "gorra-nandu-negra". */
function slugify(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'producto';
}

/** La primera ruta libre para ese nombre: gorra-negra, gorra-negra-2, gorra-negra-3… */
export function freeSlug(name: string, taken: string[]): string {
  const used = new Set([...RESERVED_SLUGS, ...taken]);
  const base = slugify(name);
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? '' : `-${n}`;
    const slug = base.slice(0, MAX_SLUG_LENGTH - suffix.length).replace(/-$/, '') + suffix;
    if (!used.has(slug)) return slug;
  }
}

/** Los últimos creados: si el producto llegó a crearse, está entre ellos. */
async function latestProducts(): Promise<ProductDetail[]> {
  try {
    return (await api.get<Paginated<ProductDetail>>('/admin/products?sort=recientes&limit=50')).data;
  } catch {
    throw new UnsureError();
  }
}

// Lo que se cambia con un PATCH del producto; las fotos van aparte.
const FIELDS = ['nombre', 'descripcion', 'precio', 'stock', 'glb_url'] as const;

/**
 * El alta de una pantalla. Devuelve la función que crea el producto; si un intento anterior se cortó y ya estaba
 * creado, le guarda lo que se cambió después y devuelve ese.
 * Rechaza con UnsureError si pudo quedar creado; con cualquier otro error, no se creó.
 */
export function productCreator() {
  let sent: NewProduct | null = null;
  // Los modelos que se mandaron: la URL de un archivo subido no se repite, así que el producto que la tiene es este.
  const models = new Set<string>();
  // Lo que se cambió después de mandarlo.
  const changed = new Set<(typeof FIELDS)[number]>();

  const findCreated = (products: ProductDetail[]) => products.find(({ glb_url }) => models.has(glb_url));

  async function saveChanges(id: string, product: NewProduct, gallery: Gallery, signal: AbortSignal): Promise<ProductDetail> {
    try {
      if (changed.size > 0) {
        await api.patch(`/products/${id}`, Object.fromEntries([...changed].map((field) => [field, product[field]])));
      }
      return await syncGallery(id, gallery, signal);
    } catch (error) {
      throw new UnsureError(sentence(toApiError(error).message));
    }
  }

  return async function createProduct(product: NewProduct, gallery: Gallery, signal: AbortSignal): Promise<ProductDetail> {
    signal.throwIfAborted();
    const retrying = sent !== null;
    if (sent) {
      for (const field of FIELDS) if (product[field] !== sent[field]) changed.add(field);
      const created = findCreated(await latestProducts());
      if (created) return saveChanges(created.id, product, gallery, signal);
    }

    // Sin descripción, no se manda.
    const { descripcion, ...rest } = product;
    const body = descripcion === null ? rest : { ...rest, descripcion };
    const taken: string[] = [];
    let { slug } = product;
    for (;;) {
      signal.throwIfAborted();
      sent = product;
      models.add(product.glb_url);
      try {
        return await api.post<ProductDetail>('/products', { ...body, slug });
      } catch (error) {
        const { status } = toApiError(error);
        const answered = status >= 400 && status < 500;
        if (answered && status !== 409) throw error;

        // Sin respuesta, o con la ruta ya usada: puede ser este mismo.
        const latest = await latestProducts();
        const created = findCreated(latest);
        if (created) return retrying ? saveChanges(created.id, product, gallery, signal) : created;
        if (!answered) throw error;
        // La ruta es de otro producto: sigue la próxima.
        taken.push(slug, ...latest.map((other) => other.slug));
        slug = freeSlug(product.nombre, taken);
      }
    }
  };
}
