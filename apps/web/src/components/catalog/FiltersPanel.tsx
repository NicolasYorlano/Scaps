import PriceField from './PriceField';
import { fieldTextClassName } from './toolbar-styles';
import Checkbox from '@/components/ui/Checkbox';
import { fieldLabelClassName, textLinkClassName } from '@/components/ui/text-styles';
import type { CatalogDraft } from '@/hooks/catalog/useCatalogDraft';

// Los usa la barra: uno para abrirlo y otro para llevar el foco al rango mal puesto.
export const FILTERS_PANEL_ID = 'catalog-filters';
export const PRICE_MIN_ID = 'catalog-price-min';
const PRICE_MAX_ID = 'catalog-price-max';
const RANGE_ERROR_ID = 'catalog-price-error';
const PENDING_ID = 'catalog-pending';

type Props = {
  /** Solo importa en el celular: desde md está siempre a la vista. */
  open: boolean;
  draft: CatalogDraft;
  onClear: () => void;
};

/** Los filtros que se cargan y se aplican juntos: el precio y el stock. */
export default function FiltersPanel({ open, draft, onClear }: Props) {
  const { values, dirty, canClear, showRangeError, update } = draft;

  return (
    <div
      id={FILTERS_PANEL_ID}
      role="group"
      aria-label="Filtros"
      // Entre md y lg todo va más apretado: es lo que deja la barra en una sola fila.
      className={`${open ? 'flex' : 'hidden'} mt-3 flex-col gap-3 rounded-scaps border border-scaps-border bg-scaps-card p-3 md:mt-6 md:flex md:flex-row lg:mt-4 md:flex-wrap md:items-center md:px-4 md:max-lg:gap-2 md:max-lg:px-3`}
    >
      <span aria-hidden="true" className={`hidden lg:block ${fieldLabelClassName}`}>
        Filtros
      </span>
      <PriceField
        id={PRICE_MIN_ID}
        label="Precio mín."
        value={values.priceMin}
        onChange={(priceMin) => update({ priceMin })}
        invalid={showRangeError}
        errorId={RANGE_ERROR_ID}
      />
      <PriceField
        id={PRICE_MAX_ID}
        label="Precio máx."
        value={values.priceMax}
        onChange={(priceMax) => update({ priceMax })}
        invalid={showRangeError}
        errorId={RANGE_ERROR_ID}
      />
      {showRangeError && (
        // Mismo texto que devuelve el backend para este caso.
        <p
          id={RANGE_ERROR_ID}
          role="alert"
          className="text-xs font-medium text-scaps-error md:order-last md:basis-full"
        >
          El precio mínimo no puede ser mayor que el máximo
        </p>
      )}
      <label className={`flex h-11 cursor-pointer items-center gap-2 rounded-scaps border border-scaps-border-input px-3.5 ${fieldTextClassName} text-scaps-text-secondary`}>
        <Checkbox checked={values.inStock} onChange={(inStock) => update({ inStock })} />
        Con stock
      </label>
      <div className="flex items-center gap-3 md:ml-auto md:max-lg:gap-2">
        {canClear && (
          <button
            type="button"
            onClick={onClear}
            className={`h-12 shrink-0 px-2 text-sm md:h-11 ${textLinkClassName}`}
          >
            Limpiar<span className="md:max-lg:sr-only"> filtros</span>
          </button>
        )}
        <button
          type="submit"
          aria-describedby={dirty ? PENDING_ID : undefined}
          // Con cambios sin aplicar se rellena: es lo que falta tocar.
          className={`h-12 flex-1 rounded-scaps border px-6 text-sm font-medium transition-colors md:h-11 md:flex-none md:max-lg:px-5 ${dirty ? 'border-scaps-text bg-scaps-text text-scaps-page hover:border-scaps-text-secondary hover:bg-scaps-text-secondary' : 'border-scaps-border-primary text-scaps-text-on-primary hover:bg-scaps-card-highlight'}`}
        >
          Aplicar
        </button>
        {dirty && (
          <span id={PENDING_ID} className="sr-only">
            Hay cambios sin aplicar
          </span>
        )}
      </div>
    </div>
  );
}
