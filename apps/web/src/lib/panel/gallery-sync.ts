// La galería se edita entera en la pantalla y se guarda junta: acá se compara lo guardado con lo editado
// y salen los pedidos que faltan.
import { api } from '@/lib/api';
import {MAX_IMAGES, coverImage, coverKey, keptPhotos, type Gallery, type Photo} from './product-images';
import type { GalleryImage, ProductDetail } from '@/types/product';

type GalleryRequest =
  | { type: 'add'; photo: Photo; body: Partial<GalleryImage> }
  | { type: 'remove'; id: string }
  | { type: 'update'; id: string; body: Partial<GalleryImage> };

/** Los pedidos que llevan la galería guardada a la editada, en orden. Vacío: no hay nada sin guardar. */
function galleryRequests(saved: GalleryImage[], gallery: Gallery): GalleryRequest[] {
  // Una nueva puede estar ya guardada, si la conexión se cortó justo después de agregarla: se la reconoce por su URL.
  const find = (photo: Photo) => saved.find(({ id, url }) => (photo.id === null ? url === photo.url : id === photo.id));

  const next = keptPhotos(gallery)
    .map((photo) => ({ photo, current: find(photo) }))
    // Una guardada que ya no está se borró desde otra pestaña.
    .filter(({ photo, current }) => current !== undefined || photo.id === null);

  // Si las guardadas siguen en su orden y las nuevas van al final, no hace falta numerarlas de nuevo. Con el número
  // repetido (un guardado que se cortó), sí: el servidor las puede devolver en cualquier orden.
  const places = next.map(({ current }) => current?.orden ?? Infinity);
  const reordered = places.some((place, i) => i > 0 && place !== Infinity && place <= places[i - 1]);

  const cover = coverKey(gallery);
  const currentCover = coverImage({ imagenes: saved });

  const adds: GalleryRequest[] = [];
  const updates: GalleryRequest[] = [];
  next.forEach(({ photo, current }, orden) => {
    const alt = photo.alt.trim();
    const body: Partial<GalleryImage> = {};
    if (alt !== current?.alt.trim()) body.alt = alt;
    if (reordered && orden !== current?.orden) body.orden = orden;
    if (photo.key === cover && (!current || current !== currentCover)) body.es_principal = true;

    if (!current) adds.push({ type: 'add', photo, body });
    else if (Object.keys(body).length > 0) updates.push({ type: 'update', id: current.id, body });
  });

  // Solo las que se quitaron acá: si se agregó otra desde otra pestaña, queda.
  const removes = gallery.photos.flatMap((photo): GalleryRequest[] => {
    const current = photo.removed ? find(photo) : undefined;
    return current ? [{ type: 'remove', id: current.id }] : [];
  });

  // Primero se suma y después se borra: así nunca queda sin fotos. Cuando ya no entra otra, de a una y una.
  const room = MAX_IMAGES - saved.length;
  return [
    ...adds.slice(0, room),
    ...removes.flatMap((remove, i) => [remove, ...adds.slice(room + i, room + i + 1)]),
    ...adds.slice(room + removes.length),
    ...updates,
  ];
}

/** Si en la pantalla hay algo distinto de lo guardado. Un número repetido no cuenta hasta que se guarde otra cosa. */
export function galleryChanged(saved: GalleryImage[], gallery: Gallery): boolean {
  return galleryRequests(saved.map((image, orden) => ({ ...image, orden })), gallery).length > 0;
}

function send(productId: string, request: GalleryRequest): Promise<unknown> {
  const path = `/products/${productId}/images`;
  if (request.type === 'add') return api.post(path, { url: request.photo.url, ...request.body });
  if (request.type === 'remove') return api.delete(`${path}/${request.id}`);
  return api.patch(`${path}/${request.id}`, request.body);
}

/**
 * Guarda la galería y devuelve el producto como quedó. Compara contra lo que hay en el servidor en ese momento:
 * si algo falla a mitad de camino, volver a llamarla sigue desde ahí. Las nuevas ya tienen que estar subidas.
 * Con `signal` cortada, rechaza sin mandar lo que falta.
 */
export async function syncGallery(productId: string, gallery: Gallery, signal: AbortSignal): Promise<ProductDetail> {
  const read = () => api.get<ProductDetail>(`/admin/products/${productId}`);
  const product = await read();
  const requests = galleryRequests(product.imagenes, gallery);
  for (const request of requests) {
    signal.throwIfAborted();
    await send(productId, request);
  }
  return requests.length > 0 ? read() : product;
}
