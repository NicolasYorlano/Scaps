import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import FiltersPanel, { FILTERS_PANEL_ID, PRICE_MIN_ID } from './FiltersPanel';
import { fieldBoxClassName } from './toolbar-styles';
import ChevronIcon from '@/components/icons/ChevronIcon';
import SearchInput from '@/components/ui/SearchInput';
import { useCatalogDraft, type DraftValues } from '@/hooks/catalog/useCatalogDraft';
import {SEARCH_MAX_LENGTH, SORT_OPTIONS, countPanelFilters, isRangeInvalid, type CatalogFilters, type CatalogSort} from '@/lib/catalog/catalog-filters';
import { focusField, isTouchScreen } from '@/lib/forms';

const SEARCH_ID = 'catalog-search';
const SORT_ID = 'catalog-sort';
const TOGGLE_ID = 'catalog-filters-toggle';

type Props = {
  /** Lo aplicado: sale de la URL. */
  filters: CatalogFilters;
  onApply: (next: CatalogFilters, options?: { replace?: boolean }) => void;
  onClear: () => void;
  /** Lleva el foco al resumen de resultados, cuando el control usado desaparece. */
  onFocusResults: () => void;
  /** El título de la pantalla: comparte fila con el buscador. */
  children: ReactNode;
};

/** Buscador, orden y barra de filtros del catálogo. */
export default function CatalogToolbar({ filters, onApply, onClear, onFocusResults, children }: Props) {
  const draft = useCatalogDraft(filters);
  // Solo importa en el celular: desde md la barra está siempre a la vista.
  const [open, setOpen] = useState(false);
  // Lo que dejó aplicado el último cambio de orden, mientras el foco siga en el select.
  const sortStreak = useRef<string | null>(null);

  const activeCount = countPanelFilters(filters);

  // Cualquier acción confirma todo lo que se ve en los controles.
  function apply(sort: CatalogSort, patch: Partial<DraftValues> = {}, replace = false) {
    const next = { ...draft.values, ...patch };

    if (isRangeInvalid(next.priceMin, next.priceMax)) {
      draft.reject(patch);
      // El orden no depende del rango: se aplica igual.
      if (sort !== filters.sort) onApply({ ...filters, sort }, { replace });
      else focusField(PRICE_MIN_ID);
      return;
    }

    draft.discard();
    setOpen(false); // en el celular deja ver los resultados
    onApply(
      { sort, q: next.q.trim(), priceMin: next.priceMin, priceMax: next.priceMax, inStock: next.inStock },
      { replace },
    );

    // La barra se pliega con el control que tenía el foco: vuelve al botón que la abre.
    if (open) focusField(TOGGLE_ID);
    // Soltar el campo cierra el teclado en pantalla.
    else if (isTouchScreen() && document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    apply(filters.sort);
  }

  // Varios cambios de orden seguidos (las flechas del teclado) son una sola entrada del historial.
  function changeSort(sort: CatalogSort) {
    const replace = sortStreak.current === `${draft.base}|${filters.sort}`;
    const appliedBase = draft.rangeInvalid ? draft.base : draft.nextBase;
    apply(sort, {}, replace);
    sortStreak.current = `${appliedBase}|${sort}`;
  }

  function clearSearch() {
    apply(filters.sort, { q: '' });
    // El botón desaparece. En el celular el buscador abriría el teclado.
    if (isTouchScreen()) onFocusResults();
    else focusField(SEARCH_ID);
  }

  function clear() {
    draft.discard();
    setOpen(false);
    onClear();
  }

  function togglePanel() {
    // Plegar sin aplicar descarta lo cargado en la barra.
    if (open) draft.discardPanel();
    setOpen(!open);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-6">
        {children}

        {/* role="search" acá y no en el form: el título de la pantalla queda afuera. */}
        <div role="search" className="flex min-w-0 flex-col gap-3 md:flex-1 md:flex-row md:items-center md:justify-end">
          <SearchInput
            id={SEARCH_ID}
            label="Buscar en el catálogo"
            placeholder="Buscar gorras…"
            maxLength={SEARCH_MAX_LENGTH}
            value={draft.values.q}
            onChange={(q) => draft.update({ q })}
            onClear={clearSearch}
            className="w-full md:max-w-92"
          />

          <div className="flex items-center gap-3">
            <div className={`${fieldBoxClassName} relative min-w-0 flex-1 border-scaps-border-input md:flex-none`}>
              <label
                htmlFor={SORT_ID}
                className="shrink-0 pl-3.5 whitespace-nowrap text-scaps-text-muted max-lg:sr-only"
              >
                Ordenar por
              </label>
              {/* Fondo opaco: con uno transparente, Chrome abre el desplegable en blanco y no se lee. */}
              <select
                id={SORT_ID}
                value={filters.sort}
                onChange={(e) => changeSort(e.target.value as CatalogSort)}
                onBlur={() => {
                  sortStreak.current = null;
                }}
                className="h-full min-w-0 flex-1 cursor-pointer appearance-none truncate rounded-scaps bg-scaps-sunken pr-8 pl-3.5 text-scaps-text outline-none md:pr-9 lg:pl-2"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronIcon className="pointer-events-none absolute right-3.5 size-3 text-scaps-text-muted" />
            </div>

            <button
              id={TOGGLE_ID}
              type="button"
              aria-expanded={open}
              aria-controls={FILTERS_PANEL_ID}
              aria-label={
                activeCount > 0
                  ? `Filtros, ${activeCount} ${activeCount === 1 ? 'aplicado' : 'aplicados'}`
                  : undefined
              }
              onClick={togglePanel}
              className={`h-11 shrink-0 rounded-scaps border px-4 text-sm font-medium transition-colors hover:bg-scaps-card-highlight md:hidden ${activeCount > 0 ? 'border-scaps-border-primary text-scaps-text-on-primary' : 'border-scaps-border-input text-scaps-text-secondary'}`}
            >
              {activeCount > 0 ? `Filtros · ${activeCount}` : 'Filtros'}
            </button>
          </div>
        </div>
      </div>

      <FiltersPanel open={open} draft={draft} onClear={clear} />
    </form>
  );
}
