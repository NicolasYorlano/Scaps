// Las reglas de las imágenes de un producto: las comparten el alta y la galería de la edición.
import type { GalleryImage, ProductDetail } from '@/types/product';

// El tope del contrato: entre 1 y 10 imágenes por producto.
export const MAX_IMAGES = 10;
// El tope del backend para el texto alternativo.
export const MAX_ALT_LENGTH = 150;

/** La portada; si faltara, la primera de la galería. Sin ninguna, null: la fila no se rompe. */
export function coverImage({ imagenes }: Pick<ProductDetail, 'imagenes'>): GalleryImage | null {
  return imagenes.find((image) => image.es_principal) ?? imagenes[0] ?? null;
}

/** Una foto mientras se edita la galería: guardada, o elegida recién y sin guardar. */
export type Photo = {
  /** La identifica mientras se edita. */
  key: string;
  /** El de la foto guardada; null si es nueva. */
  id: string | null;
  /** Dónde está subida; null si todavía no se subió. */
  url: string | null;
  /** El archivo de una nueva. */
  file: File | null;
  /** Lo que se ve: la guardada o, si es nueva, el archivo local. */
  preview: string;
  alt: string;
  /** Se quitó: se borra al guardar. */
  removed: boolean;
};

export type Gallery = {
  photos: Photo[];
  /** La elegida como portada. Si se quita, pasa a serlo la primera que queda. */
  cover: string | null;
  /** Por qué quedaron afuera algunos de los últimos archivos elegidos. */
  rejected: string[];
};

/** La galería guardada, lista para editar. En el alta, vacía. */
export function editableGallery(product: Pick<ProductDetail, 'imagenes'>): Gallery {
  return {
    photos: product.imagenes.map(({ id, url, alt }) => ({ key: id, id, url, file: null, preview: url, alt, removed: false })),
    cover: coverImage(product)?.id ?? null,
    rejected: [],
  };
}

/** Las que van a quedar en el producto. */
export function keptPhotos({ photos }: Gallery): Photo[] {
  return photos.filter(({ removed }) => !removed);
}

/** La portada de la galería que se edita. */
export function coverKey(gallery: Gallery): string | null {
  const kept = keptPhotos(gallery);
  return (kept.find(({ key }) => key === gallery.cover) ?? kept[0])?.key ?? null;
}

export const ADD_PHOTOS_ID = 'photos-add';

export function photoTextId({ key }: Photo): string {
  return `photo-text-${key}`;
}

export function photoRemoveId({ key }: Photo): string {
  return `photo-remove-${key}`;
}

export function photoUndoId({ key }: Photo): string {
  return `photo-undo-${key}`;
}

/** Antes o después en la galería. */
export type PhotoStep = -1 | 1;

export function photoMoveId({ key }: Photo, step: PhotoStep): string {
  return `photo-move-${step < 0 ? 'up' : 'down'}-${key}`;
}

/** El id de lo primero que falta en la galería, para focusField: una foto, o la frase de alguna. Sin nada, null. */
export function firstInvalidPhoto(gallery: Gallery): string | null {
  const kept = keptPhotos(gallery);
  if (kept.length === 0) return ADD_PHOTOS_ID;
  const invalid = kept.find(({ alt }) => alt.trim() === '');
  return invalid ? photoTextId(invalid) : null;
}

// Lo que suele decir la frase de cada foto.
const VIEWS = [
  { label: 'De frente', text: 'vista de frente' },
  { label: 'De costado', text: 'vista de costado' },
  { label: 'De atrás', text: 'vista de atrás' },
  { label: 'Desde arriba', text: 'vista desde arriba' },
];

/** Las frases que se escriben con un clic, con el nombre del producto adelante. En el alta puede no haber nombre todavía. */
export function suggestedTexts(productName: string): { label: string; text: string }[] {
  return VIEWS.map(({ label, text }) => ({
    label,
    text: productName === '' ? text[0].toUpperCase() + text.slice(1) : `${productName} — ${text}`,
  }));
}

/** Cambió el nombre del producto: las frases sugeridas lo siguen. Las escritas a mano quedan igual. */
export function renameSuggested(gallery: Gallery, before: string, after: string): Gallery {
  const next = suggestedTexts(after);
  const byText = new Map(suggestedTexts(before).map(({ text }, i) => [text, next[i].text]));
  return { ...gallery, photos: gallery.photos.map((photo) => ({ ...photo, alt: byText.get(photo.alt) ?? photo.alt })) };
}
