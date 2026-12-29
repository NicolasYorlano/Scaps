import type { DragEvent } from 'react';
import DropOverlay from './DropOverlay';
import FileButton from './FileButton';
import PhotoRow from './PhotoRow';
import PanelSection from '@/components/panel/PanelSection';
import ProductImage from '@/components/product/ProductImage';
import { buttonClassName } from '@/components/ui/button';
import { useFileDrop } from '@/hooks/panel/useFileDrop';
import { usePhotoGallery } from '@/hooks/panel/usePhotoGallery';
import { ADD_PHOTOS_ID, MAX_IMAGES, photoUndoId, type Gallery, type Photo } from '@/lib/panel/product-images';
import { IMAGE_ACCEPT, type CurrentUpload } from '@/lib/panel/uploads';

const TITLE_ID = 'photos-title';
const MESSAGES_ID = 'photos-messages';

// Una miniatura que se arrastra viaja como un archivo: al soltarla se sumaría una copia.
function keepImagesStill(event: DragEvent) {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
}

/** El lugar de una foto guardada que se quitó: hasta guardar, se puede deshacer. */
function RemovedPhoto({ photo, onRestore }: { photo: Photo; onRestore: () => void }) {
  return (
    <li className="flex items-center gap-3 py-3 sm:gap-5">
      <div className="w-11 shrink-0 opacity-40">
        <ProductImage image={{ url: photo.preview, alt: '' }} aspect="square" decorative />
      </div>
      <p className="min-w-0 flex-1 text-sm text-scaps-text-muted">Se borra al guardar</p>
      <button
        id={photoUndoId(photo)}
        type="button"
        onClick={onRestore}
        className={`${buttonClassName('secondary', 'xs')} shrink-0`}
      >
        Deshacer<span className="sr-only">: no borrar la foto</span>
      </button>
    </li>
  );
}

type Props = {
  gallery: Gallery;
  onChange: (gallery: Gallery) => void;
  productName: string;
  /** La pantalla ya intentó guardar: desde ahí se marca lo que falta. */
  submitAttempted: boolean;
  /** El archivo que se está subiendo, o el que no se pudo subir. */
  upload: CurrentUpload | null;
};

/**
 * Las fotos de un producto: agregar varias juntas, decir qué se ve en cada una, elegir la portada, ordenarlas y
 * quitarlas. No llama a la API: la pantalla guarda todo junto.
 */
export default function PhotoGallery({ gallery, onChange, productName, submitAttempted, upload }: Props) {
  const { kept, cover, full, news, add, setText, makeCover, move, remove, restore } = usePhotoGallery(gallery, onChange);
  const drop = useFileDrop(add, full);

  // En el alta son todas nuevas.
  const allNew = gallery.photos.every(({ id }) => id === null);
  const noneError = submitAttempted && kept.length === 0 ? `${allNew ? 'Agregá' : 'Dejá'} al menos una foto` : null;
  const messages = noneError ? [noneError, ...gallery.rejected] : gallery.rejected;

  return (
    <PanelSection
      id={TITLE_ID}
      title="Fotos"
      aside={
        <div className="flex items-center gap-4">
          <span className="text-sm text-scaps-text-muted tabular-nums">
            {kept.length} de {MAX_IMAGES}
          </span>
          <FileButton id={ADD_PHOTOS_ID} accept={IMAGE_ACCEPT} multiple off={full} onFiles={add} describedBy={MESSAGES_ID}>
            Agregar fotos
          </FileButton>
        </div>
      }
    >
      <div {...drop.handlers} className="relative">
        <div id={MESSAGES_ID} className="flex flex-col gap-1 text-sm wrap-break-word">
          <p className="text-scaps-text-muted">
            {full
              ? `Ya están las ${MAX_IMAGES}: para sumar otra, quitá una.`
              : 'PNG, JPG o WebP, de hasta 2 MB cada una.'}
            {!full && <span className="pointer-coarse:hidden"> También podés arrastrarlas acá.</span>}
          </p>
          {messages.length > 0 && (
            <div role="alert" className="flex flex-col gap-1 font-medium text-scaps-error">
              {messages.map((message, i) => (
                <p key={i}>{message}</p>
              ))}
            </div>
          )}
        </div>
        <p className="mt-1 text-sm text-scaps-text-muted">
          Escribí qué se ve en cada una: es lo que escucha quien no puede ver la foto.
        </p>

        <ol onDragStart={keepImagesStill} className="mt-1 -mb-5 divide-y divide-scaps-border-row empty:hidden">
          {gallery.photos.map((photo) =>
            !photo.removed ? (
              <PhotoRow
                key={photo.key}
                photo={photo}
                position={kept.indexOf(photo) + 1}
                total={kept.length}
                cover={photo.key === cover}
                productName={productName}
                textError={submitAttempted && photo.alt.trim() === '' ? 'Escribí qué se ve en esta foto' : null}
                upload={upload}
                fileLabel={allNew ? undefined : 'Nueva'}
                onText={(alt) => setText(photo, alt)}
                onCover={() => makeCover(photo)}
                onMove={(step) => move(photo, step)}
                onRemove={() => remove(photo)}
              />
            ) : (
              photo.id !== null && <RemovedPhoto key={photo.key} photo={photo} onRestore={() => restore(photo)} />
            ),
          )}
        </ol>

        {drop.over && <DropOverlay>Soltá las fotos acá</DropOverlay>}
      </div>

      <p role="status" className="sr-only">
        {news}
      </p>
    </PanelSection>
  );
}
