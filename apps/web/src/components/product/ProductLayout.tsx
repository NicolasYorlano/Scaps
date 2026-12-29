import type { ReactNode } from 'react';

// En una columna el orden es nombre y precio, fotos, descripción. Desde lg las fotos van a la izquierda, a lo alto de las dos filas.
const layoutClassName =
  'mt-6 grid grid-cols-[minmax(0,1fr)] gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-4 xl:gap-x-16';
const headerClassName =
  'flex flex-col gap-3 lg:col-start-2 lg:row-start-1 lg:gap-5';
// self-start: sin estirarse al alto de los datos, la galería mide lo que la foto.
// sticky: con una descripción larga, la foto sigue a la vista mientras se lee.
const galleryClassName =
  'flex min-w-0 flex-col gap-3 self-start lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 xl:flex-row xl:gap-4';
const infoClassName = 'flex flex-col gap-6 lg:col-start-2 lg:row-start-2';

// Más chico en una columna: en la primera pantalla de un celular entran el nombre, el precio y la foto.
export const productTitleClassName = 'text-heading lg:text-title';

type Props = {
  header: ReactNode;
  gallery: ReactNode;
  /** Es el esqueleto: late, y un lector de pantalla no lo lee. */
  loading?: boolean;
  /** La descripción y la compra. */
  children: ReactNode;
};

/** El armado de la ficha. Lo comparte el esqueleto: así tiene siempre la misma forma. */
export default function ProductLayout({ header, gallery, loading = false, children }: Props) {
  return (
    <div aria-hidden={loading || undefined} className={`${layoutClassName} ${loading ? 'motion-safe:animate-pulse' : ''}`}>
      <header className={headerClassName}>{header}</header>
      <div className={galleryClassName}>{gallery}</div>
      <div className={infoClassName}>{children}</div>
    </div>
  );
}
