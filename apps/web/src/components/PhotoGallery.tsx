import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import AlertIcon from './AlertIcon';
import ArrowIcon from './ArrowIcon';
import FileButton from './FileButton';
import GrowingTextarea from './GrowingTextarea';
import ImageIcon from './ImageIcon';
import PanelSection from './PanelSection';
import ProductImage from './ProductImage';
import TrashIcon from './TrashIcon';
import { useFileDrop } from '../hooks/useFileDrop';
import { focusField, isTouchScreen } from '../lib/forms';
import {ADD_PHOTOS_ID, MAX_ALT_LENGTH, MAX_IMAGES, coverKey, keptPhotos, photoTextId, type Gallery, type Photo} from '../lib/product-images';
import { IMAGE_ACCEPT, formatFileSize, imageFileError } from '../lib/uploads';

const TITLE_ID = 'photos-title';
const MESSAGES_ID = 'photos-messages';

// Lo que suele decir la frase de cada foto. Un clic la escribe, con el nombre del producto adelante.
const VIEWS = [
  { label: 'De frente', text: 'vista de frente' },
  { label: 'De costado', text: 'vista de costado' },
  { label: 'De atrás', text: 'vista de atrás' },
  { label: 'Desde arriba', text: 'vista desde arriba' },
];

// Cada foto:
//   celular: la foto y, a su lado, los botones en dos renglones que miden lo mismo; la frase abajo, a todo el ancho
//   sm: la foto a la izquierda; a su lado la frase, con los botones debajo
const rowClassName =
  'grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-3 py-5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-x-5';
const actionsClassName =
  'col-start-2 row-start-1 grid grid-cols-[2.75rem_2.75rem_minmax(0,1fr)_2.75rem] gap-y-2 sm:row-start-2 sm:-mt-1 sm:-ml-2.5 sm:flex sm:items-center sm:gap-1';

const actionClassName =
  'flex h-11 items-center justify-center gap-2 rounded-scaps border border-transparent text-sm font-medium whitespace-nowrap transition-colors sm:h-10';
const neutralActionClassName = `${actionClassName} text-scaps-text-secondary enabled:hover:border-scaps-border-input enabled:hover:text-scaps-text aria-disabled:cursor-not-allowed aria-disabled:text-scaps-border-input aria-disabled:hover:border-transparent aria-disabled:hover:text-scaps-border-input`;

const badgeClassName =
  'pointer-events-none absolute top-1.5 left-1.5 rounded-full border border-scaps-page/15 bg-scaps-feature px-2 py-0.5 text-[11px] leading-4 font-medium tracking-wider whitespace-nowrap text-scaps-page uppercase';

function removeId({ key }: Photo) {
  return `photo-remove-${key}`;
}

function undoId({ key }: Photo) {
  return `photo-undo-${key}`;
}

/** Antes o después en la galería. */
type Step = -1 | 1;

function moveId({ key }: Photo, step: Step) {
  return `photo-move-${step < 0 ? 'up' : 'down'}-${key}`;
}

// Una miniatura que se arrastra viaja como un archivo: al soltarla se sumaría una copia.
function keepImagesStill(event: DragEvent) {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
}

type RowProps = {
  photo: Photo;
  /** Su lugar entre las que quedan, desde 1. */
  position: number;
  total: number;
  cover: boolean;
  /** Para armar las frases sugeridas. */
  productName: string;
  /** Falta la frase: se marca recién al intentar guardar. */
  textError: string | null;
  /** No se pudo subir. */
  failed: boolean;
  onText: (alt: string) => void;
  onCover: () => void;
  onMove: (step: Step) => void;
  onRemove: () => void;
};

function PhotoRow({photo, position, total, cover, productName, textError, failed, onText, onCover, onMove, onRemove}: RowProps) {
  const id = photoTextId(photo);
  const errorId = `${id}-error`;
  const fileId = `${id}-file`;
  const suggestions = VIEWS.map(({ label, text }) => ({ label, text: `${productName} — ${text}` }));
  // Mientras diga una de ellas se puede cambiar por otra; con una frase propia, ya no hacen falta.
  const suggesting = photo.alt === '' || (photo.file !== null && suggestions.some(({ text }) => text === photo.alt));

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Es una sola frase: Enter guarda, como en los otros campos.
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <li className={rowClassName}>
      <div className="relative sm:row-span-2">
        <ProductImage image={{ url: photo.preview, alt: '' }} aspect="square" decorative />
        {cover && <span className={badgeClassName}>Portada</span>}
      </div>

      <div className="col-span-2 row-start-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        <label htmlFor={id} className="text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase">
          Qué se ve en la foto {position}
        </label>
        <GrowingTextarea
          id={id}
          name={id}
          rows={1}
          autoComplete="off"
          maxLength={MAX_ALT_LENGTH}
          value={photo.alt}
          onChange={(e) => onText(e.target.value.replace(/\s*\n\s*/g, ' '))}
          onKeyDown={handleKeyDown}
          aria-invalid={textError ? true : undefined}
          aria-describedby={[textError && errorId, photo.file && fileId].filter(Boolean).join(' ') || undefined}
          className={`rounded-scaps border ${textError ? 'border-scaps-error' : 'border-scaps-border-input'} bg-scaps-sunken px-3.5 py-2.5 text-base text-scaps-text md:text-sm md:leading-5.5`}
        />
        {textError && (
          <p id={errorId} role="alert" className="text-xs font-medium text-scaps-error">
            {textError}
          </p>
        )}
        {suggesting && (
          <div className="mt-1 flex flex-wrap gap-2">
            {suggestions.map(({ label, text }) => (
              <button
                key={label}
                type="button"
                aria-pressed={text === photo.alt}
                onClick={() => {
                  onText(text);
                  // En una guardada las sugeridas se van al elegir: el foco pasa a la frase.
                  if (photo.file === null) focusField(id);
                }}
                className="h-11 rounded-full border border-scaps-border px-4 text-sm text-scaps-text-secondary transition-colors enabled:hover:border-scaps-border-primary enabled:hover:text-scaps-text aria-pressed:border-scaps-border-primary aria-pressed:bg-scaps-card-highlight aria-pressed:text-scaps-text sm:h-9 sm:px-3.5"
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {photo.file && (
          <p id={fileId} className={`flex gap-1.5 text-xs ${failed ? 'text-scaps-text' : 'text-scaps-text-muted'}`}>
            {failed && <AlertIcon className="mt-0.5 size-3.5 shrink-0 text-scaps-warning" />}
            <span className="min-w-0 wrap-break-word">
              {failed ? `No se pudo subir ${photo.file.name}` : `Nueva: ${photo.file.name}, ${formatFileSize(photo.file.size)}`}
            </span>
          </p>
        )}
      </div>

      {/* Las flechas van primero: sin Hacer portada (la portada), nada se corre. */}
      <div className={actionsClassName}>
        {([-1, 1] as const).map((step) => {
          const off = step < 0 ? position === 1 : position === total;
          const label = `Mover la foto ${position} hacia ${step < 0 ? 'arriba' : 'abajo'}`;
          return (
            <button
              key={step}
              id={moveId(photo, step)}
              type="button"
              aria-disabled={off}
              aria-label={label}
              title={step < 0 ? 'Mover hacia arriba' : 'Mover hacia abajo'}
              onClick={() => {
                if (!off) onMove(step);
              }}
              className={`w-full sm:w-10 ${neutralActionClassName}`}
            >
              <ArrowIcon down={step > 0} className="size-4.5" />
            </button>
          );
        })}
        {cover ? (
          <p className="col-span-4 row-start-2 flex min-h-11 items-center pl-3 text-sm leading-tight text-scaps-text-muted sm:min-h-10">
            Es la que se ve en el catálogo
          </p>
        ) : (
          <button
            type="button"
            aria-label={`Hacer portada a la foto ${position}`}
            onClick={onCover}
            className={`${neutralActionClassName} col-span-4 row-start-2 justify-self-start px-3`}
          >
            <ImageIcon className="size-4.5 text-scaps-feature" />
            Hacer portada
          </button>
        )}
        <button
          id={removeId(photo)}
          type="button"
          aria-label={`Quitar la foto ${position}`}
          title="Quitar"
          onClick={onRemove}
          className={`${actionClassName} col-start-4 row-start-1 -mr-3 w-11 justify-self-end text-scaps-danger enabled:hover:border-scaps-danger/70 enabled:hover:bg-scaps-danger/10 sm:ml-auto sm:w-auto sm:px-3`}
        >
          <TrashIcon className="size-4.5" />
          <span className="max-sm:hidden">Quitar</span>
        </button>
      </div>
    </li>
  );
}

type Props = {
  gallery: Gallery;
  onChange: (gallery: Gallery) => void;
  productName: string;
  /** La pantalla ya intentó guardar: desde ahí se marca lo que falta. */
  submitAttempted: boolean;
  /** El archivo que no se pudo subir. */
  failedFile: File | null;
};

/**
 * Las fotos de un producto: agregar varias juntas, decir qué se ve en cada una, elegir la portada, ordenarlas y
 * quitarlas. No llama a la API: la pantalla guarda todo junto.
 */
export default function PhotoGallery({ gallery, onChange, productName, submitAttempted, failedFile }: Props) {
  // Lo que cambió, para un lector de pantalla: el resto lo ve.
  const [news, setNews] = useState('');
  // A dónde va el foco cuando la pantalla ya cambió.
  const focusAfter = useRef<string | null>(null);
  // Las URL locales de las nuevas, para liberarlas al salir.
  const previews = useRef<string[]>([]);

  const kept = keptPhotos(gallery);
  const cover = coverKey(gallery);
  const full = kept.length >= MAX_IMAGES;
  const noneError = submitAttempted && kept.length === 0 ? 'Dejá al menos una foto' : null;
  const messages = noneError ? [noneError, ...gallery.rejected] : gallery.rejected;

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
    focusAfter.current = isTouchScreen() ? removeId(added[0]) : photoTextId(added[0]);
  }

  const drop = useFileDrop(add, full);

  function edit(photo: Photo, changes: Partial<Photo>) {
    onChange({ ...gallery, photos: gallery.photos.map((item) => (item === photo ? { ...item, ...changes } : item)) });
  }

  function move(photo: Photo, step: Step) {
    const other = kept[kept.indexOf(photo) + step];
    const photos = gallery.photos.map((item) => (item === photo ? other : item === other ? photo : item));
    onChange({ ...gallery, photos });
    setNews(`Ahora es la foto ${kept.indexOf(other) + 1}`);
    // Al cambiar de lugar, el botón puede perder el foco.
    focusAfter.current = moveId(photo, step);
  }

  function remove(photo: Photo) {
    const index = kept.indexOf(photo);
    const next = kept[index + 1] ?? kept[index - 1];
    // Una nueva se va del todo; una guardada deja su lugar, para poder deshacerlo.
    focusAfter.current = photo.id !== null ? undoId(photo) : next ? removeId(next) : ADD_PHOTOS_ID;
    setNews(photo.id !== null ? 'La foto se borra al guardar' : 'Foto quitada');
    // Una que ya subió puede estar guardada sin que se sepa: queda anotada, para borrarla si es así.
    const photos =
      photo.url === null
        ? gallery.photos.filter((item) => item !== photo)
        : gallery.photos.map((item) => (item === photo ? { ...item, removed: true } : item));
    onChange({ ...gallery, photos, rejected: [] });
  }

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

        <ol onDragStart={keepImagesStill} className="mt-1 -mb-5 divide-y divide-scaps-border-row">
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
                failed={photo.file !== null && photo.file === failedFile}
                onText={(alt) => edit(photo, { alt })}
                onCover={() => {
                  onChange({ ...gallery, cover: photo.key });
                  setNews(`La foto ${kept.indexOf(photo) + 1} es la portada`);
                  // Hacer portada desaparece: el foco pasa a la flecha de al lado.
                  focusAfter.current = moveId(photo, 1);
                }}
                onMove={(step) => move(photo, step)}
                onRemove={() => remove(photo)}
              />
            ) : (
              photo.id !== null && (
                <li key={photo.key} className="flex items-center gap-3 py-3 sm:gap-5">
                  <div className="w-11 shrink-0 opacity-40">
                    <ProductImage image={{ url: photo.preview, alt: '' }} aspect="square" decorative />
                  </div>
                  <p className="min-w-0 flex-1 text-sm text-scaps-text-muted">Se borra al guardar</p>
                  <button
                    id={undoId(photo)}
                    type="button"
                    onClick={() => {
                      edit(photo, { removed: false });
                      setNews('La foto queda');
                      focusAfter.current = removeId(photo);
                    }}
                    className="h-11 shrink-0 rounded-scaps border border-scaps-border-input px-4 text-sm font-medium whitespace-nowrap text-scaps-text-secondary transition-colors enabled:hover:border-scaps-border-primary enabled:hover:bg-scaps-card-highlight enabled:hover:text-scaps-text-on-primary"
                  >
                    Deshacer<span className="sr-only">: no borrar la foto</span>
                  </button>
                </li>
              )
            ),
          )}
        </ol>

        {drop.over && (
          <div className="pointer-events-none absolute -inset-2 flex items-center justify-center rounded-scaps border-2 border-dashed border-scaps-edit bg-scaps-card/85 sm:-inset-3">
            <p className="rounded-full bg-scaps-card-highlight px-5 py-2.5 text-base font-medium text-scaps-text">Soltá las fotos acá</p>
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {news}
      </p>
    </PanelSection>
  );
}
