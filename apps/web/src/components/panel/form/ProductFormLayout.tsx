import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import ArrowIcon from '@/components/icons/ArrowIcon';
import { adminListPath } from '@/lib/panel/admin-list';

// El armado del alta y la edición de un producto.

// Sin aire abajo: lo pone la barra de guardar, que tiene su lugar siempre reservado.
export const pageClassName = 'flex flex-1 flex-col bg-scaps-canvas px-6 pt-6 md:pt-7 lg:px-12';
export const contentClassName = 'mx-auto flex w-full max-w-311 flex-col';

/** La vuelta al listado, como estaba al salir. En el mismo lugar en las dos pantallas, también si no carga. */
export function BackLink() {
  return (
    <Link
      to={adminListPath(useLocation().state)}
      className="-my-2 inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-scaps-text-secondary transition-colors hover:text-scaps-text"
    >
      <ArrowIcon className="size-4 -rotate-90" />
      Productos
    </Link>
  );
}

/** Los campos. Mientras se guarda no se tocan, pero lo que dice cada archivo se sigue leyendo entero. */
export function ProductFieldset({ saving, children }: { saving: boolean; children: ReactNode }) {
  return (
    // La barra va afuera: con aria-disabled, su botón conserva el foco.
    <fieldset
      disabled={saving}
      // pointer-events-none: tampoco recibe archivos arrastrados. scroll-mb: la barra no tapa el mensaje del campo.
      className={`w-full min-w-0 [&_input]:scroll-mb-10 [&_textarea]:scroll-mb-10 ${saving ? 'pointer-events-none [&_:is(input,textarea,button)]:opacity-50 [&_:is(input,textarea,button)]:transition-opacity [&_:is(input,textarea,button)]:delay-150' : ''}`}
    >
      <div className={contentClassName}>{children}</div>
    </fieldset>
  );
}

/** Una columna; desde lg, `side` al costado. En el medio, lo de `side` va de a dos, abajo. */
export function ProductColumns({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start">
      <div className="grid min-w-0 gap-4 sm:gap-6">{children}</div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6 md:grid-cols-2 md:items-start lg:grid-cols-1">{side}</div>
    </div>
  );
}

const Bar = ({ className }: { className: string }) => <div className={`rounded-full bg-scaps-placeholder ${className}`} />;

function Box({ className = '', children }: { className?: string; children?: ReactNode }) {
  return <div className={`rounded-scaps border border-scaps-border bg-scaps-card p-4 sm:p-6 ${className}`}>{children}</div>;
}

// Lo que mide cada caja: la edición con un producto cargado, el alta vacía.
const EDIT_HEIGHTS = { description: 'h-41.5 md:h-20.5', photos: 'h-160', model: 'h-110.75', store: 'h-53.5' };
const NEW_HEIGHTS = { description: 'h-23.5 md:h-20.5', photos: 'h-39.5 sm:h-38.5', model: 'h-95.75 md:h-108.5 lg:h-110.75', store: 'h-40.5 sm:h-44.5' };

/** Misma forma que la pantalla cargada: nada salta cuando llega. El alta ya sabe su título. */
export function ProductFormSkeleton({ title }: { title?: string }) {
  const heights = title ? NEW_HEIGHTS : EDIT_HEIGHTS;

  return (
    <div className={contentClassName}>
      <BackLink />
      {title && <h1 className="mt-2 font-display text-heading text-scaps-text">{title}</h1>}
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {!title && (
          <>
            <div className="mt-2 flex h-lh items-center font-display text-heading">
              <Bar className="h-6 w-2/3 max-w-80" />
            </div>
            <div className="mt-2 flex h-5 items-center">
              <Bar className="h-3 w-20" />
            </div>
          </>
        )}
        <ProductColumns
          side={
            <>
              <Box className={heights.model} />
              <Box className={heights.store} />
            </>
          }
        >
          <Box>
            <div className="mb-4 flex h-7 items-center">
              <Bar className="h-4 w-16" />
            </div>
            {['h-11', heights.description, 'h-11'].map((height, i) => (
              <div key={i} className="mt-4 flex flex-col gap-1.5">
                <Bar className="my-0.5 h-3 w-20" />
                <div className={`rounded-scaps bg-scaps-placeholder ${height}`} />
              </div>
            ))}
          </Box>
          <Box className={heights.photos} />
        </ProductColumns>
      </div>
    </div>
  );
}
