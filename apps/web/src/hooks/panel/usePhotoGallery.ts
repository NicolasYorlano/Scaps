import { useEffect, useRef, useState } from 'react';
import { focusField, isTouchScreen } from '@/lib/forms';
import {ADD_PHOTOS_ID, MAX_IMAGES, coverKey, keptPhotos, photoMoveId, photoRemoveId, photoTextId, photoUndoId, type Gallery, type Photo, type PhotoStep} from '@/lib/panel/product-images';
import { imageFileError } from '@/lib/panel/uploads';

/** Lo que se le hace a la galería mientras se edita. Después de cada cambio, dice qué pasó y lleva el foco. */
export function usePhotoGallery(gallery: Gallery, onChange: (gallery: Gallery) => void) {
  // Lo que cambió, para un lector de pantalla: el resto lo ve.
  const [news, setNews] = useState('');
  // A dónde va el foco cuando la pantalla ya cambió.
  const focusAfter = useRef<string | null>(null);
  // Las URL locales de las nuevas, para liberarlas al salir.
  const previews = useRef<string[]>([]);

  const kept = keptPhotos(gallery);
  const cover = coverKey(gallery);
  const full = kept.length >= MAX_IMAGES;

  useEffect(() => {
    const urls = previews.current;
    return () => urls.splice(0).forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    const id = focusAfter.current;
    if (id === null) return;
    focusAfter.current = null;
    focusField(id);
  });

  function add(files: File[]) {
    const reasons = files.map(imageFileError);
    const valid = files.filter((_, i) => reasons[i] === null);
    const added = valid.slice(0, MAX_IMAGES - kept.length).map((file): Photo => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { key: preview, id: null, url: null, file, preview, alt: '', removed: false };
    });
    const rejected = reasons.filter((reason) => reason !== null);
    const left = valid.length - added.length;
    if (left > 0) rejected.push(`Entran hasta ${MAX_IMAGES} fotos: ${left === 1 ? 'quedó afuera 1' : `quedaron afuera ${left}`}`);

    onChange({ ...gallery, photos: [...gallery.photos, ...added], rejected });
    if (added.length === 0) return;

    setNews(added.length === 1 ? 'Se agregó 1 foto' : `Se agregaron ${added.length} fotos`);
    // Van al final, que puede estar lejos. Con pantalla táctil, el teclado taparía la foto.
    focusAfter.current = isTouchScreen() ? photoRemoveId(added[0]) : photoTextId(added[0]);
  }

  function edit(photo: Photo, changes: Partial<Photo>) {
    onChange({ ...gallery, photos: gallery.photos.map((item) => (item === photo ? { ...item, ...changes } : item)) });
  }

  function setText(photo: Photo, alt: string) {
    edit(photo, { alt });
  }

  function makeCover(photo: Photo) {
    onChange({ ...gallery, cover: photo.key });
    setNews(`La foto ${kept.indexOf(photo) + 1} es la portada`);
    // Hacer portada desaparece: el foco pasa a la flecha de al lado.
    focusAfter.current = photoMoveId(photo, 1);
  }

  function move(photo: Photo, step: PhotoStep) {
    const other = kept[kept.indexOf(photo) + step];
    const photos = gallery.photos.map((item) => (item === photo ? other : item === other ? photo : item));
    onChange({ ...gallery, photos });
    setNews(`Ahora es la foto ${kept.indexOf(other) + 1}`);
    // Al cambiar de lugar, el botón puede perder el foco.
    focusAfter.current = photoMoveId(photo, step);
  }

  function remove(photo: Photo) {
    const index = kept.indexOf(photo);
    const next = kept[index + 1] ?? kept[index - 1];
    // Una nueva se va del todo; una guardada deja su lugar, para poder deshacerlo.
    focusAfter.current = photo.id !== null ? photoUndoId(photo) : next ? photoRemoveId(next) : ADD_PHOTOS_ID;
    setNews(photo.id !== null ? 'La foto se borra al guardar' : 'Foto quitada');
    // Una que ya subió puede estar guardada sin que se sepa: queda anotada, para borrarla si es así.
    const photos =
      photo.url === null
        ? gallery.photos.filter((item) => item !== photo)
        : gallery.photos.map((item) => (item === photo ? { ...item, removed: true } : item));
    onChange({ ...gallery, photos, rejected: [] });
  }

  function restore(photo: Photo) {
    edit(photo, { removed: false });
    setNews('La foto queda');
    focusAfter.current = photoRemoveId(photo);
  }

  return { kept, cover, full, news, add, setText, makeCover, move, remove, restore };
}
