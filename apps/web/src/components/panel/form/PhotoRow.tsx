import type { KeyboardEvent } from 'react';
import UploadLine from './UploadLine';
import ArrowIcon from '@/components/icons/ArrowIcon';
import ImageIcon from '@/components/icons/ImageIcon';
import TrashIcon from '@/components/icons/TrashIcon';
import FeatureBadge from '@/components/panel/FeatureBadge';
import ProductImage from '@/components/product/ProductImage';
import GrowingTextarea from '@/components/ui/GrowingTextarea';
import { fieldLabelClassName } from '@/components/ui/text-styles';
import { focusField } from '@/lib/forms';
import { MAX_ALT_LENGTH, photoMoveId, photoRemoveId, photoTextId, suggestedTexts, type Photo, type PhotoStep } from '@/lib/panel/product-images';
import type { CurrentUpload } from '@/lib/panel/uploads';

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

type Props = {
  photo: Photo;
  /** Su lugar entre las que quedan, desde 1. */
  position: number;
  total: number;
  cover: boolean;
  /** Para armar las frases sugeridas. */
  productName: string;
  /** Falta la frase: se marca recién al intentar guardar. */
  textError: string | null;
  upload: CurrentUpload | null;
  /** Lo que va adelante del nombre del archivo. */
  fileLabel?: string;
  onText: (alt: string) => void;
  onCover: () => void;
  onMove: (step: PhotoStep) => void;
  onRemove: () => void;
};

/** Una foto que queda: qué se ve en ella, su lugar, si es la portada y quitarla. */
export default function PhotoRow({photo, position, total, cover, productName, textError, upload, fileLabel, onText, onCover, onMove, onRemove}: Props) {
  const id = photoTextId(photo);
  const errorId = `${id}-error`;
  const fileId = `${id}-file`;
  const suggestions = suggestedTexts(productName);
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
        {cover && <FeatureBadge className="pointer-events-none absolute top-1.5 left-1.5">Portada</FeatureBadge>}
      </div>

      <div className="col-span-2 row-start-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        <label htmlFor={id} className={fieldLabelClassName}>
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
        {photo.file && <UploadLine id={fileId} file={photo.file} url={photo.url} upload={upload} label={fileLabel} className="text-xs" />}
      </div>

      {/* Las flechas van primero: sin Hacer portada (la portada), nada se corre. */}
      <div className={actionsClassName}>
        {([-1, 1] as const).map((step) => {
          const off = step < 0 ? position === 1 : position === total;
          const label = `Mover la foto ${position} hacia ${step < 0 ? 'arriba' : 'abajo'}`;
          return (
            <button
              key={step}
              id={photoMoveId(photo, step)}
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
          id={photoRemoveId(photo)}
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
