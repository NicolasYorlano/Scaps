import { useState } from 'react';
import { hasActiveFilters, isRangeInvalid, type CatalogFilters } from '@/lib/catalog/catalog-filters';

/** Lo que se aplica junto. El orden no: se aplica al elegirlo. */
export type DraftValues = Pick<CatalogFilters, 'q' | 'priceMin' | 'priceMax' | 'inStock'>;

// Lo escrito y todavía sin aplicar. `base` recuerda de qué filtros salió:
// si la URL cambia (Atrás, Limpiar filtros), deja de valer y se ve lo aplicado.
type Draft = DraftValues & { base: string };

function baseOf(values: DraftValues): string {
  return JSON.stringify([values.q, values.priceMin, values.priceMax, values.inStock]);
}

/** Lo que se ve en los controles del catálogo, que se adelanta a lo aplicado (`filters`, que sale de la URL). */
export function useCatalogDraft(filters: CatalogFilters) {
  const base = baseOf(filters);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const current: Draft =
    draft?.base === base
      ? draft
      : { base, q: filters.q, priceMin: filters.priceMin, priceMax: filters.priceMax, inStock: filters.inStock };
  const nextBase = baseOf({ ...current, q: current.q.trim() });
  const rangeInvalid = isRangeInvalid(current.priceMin, current.priceMax);

  function update(patch: Partial<DraftValues>) {
    setDraft({ ...current, ...patch });
  }

  /** Vuelve a verse lo aplicado. */
  function discard() {
    setDraft(null);
    setSubmitAttempted(false);
  }

  /** Lo mismo, sin tocar lo escrito en el buscador. */
  function discardPanel() {
    update({ priceMin: filters.priceMin, priceMax: filters.priceMax, inStock: filters.inStock });
    setSubmitAttempted(false);
  }

  /** Se intentó aplicar un rango al revés: lo escrito queda, con su error. */
  function reject(patch: Partial<DraftValues>) {
    update(patch);
    setSubmitAttempted(true);
  }

  return {
    values: current,
    /** Los filtros aplicados y los que quedarían al aplicar, en un texto para compararlos. */
    base,
    nextBase,
    rangeInvalid,
    // Derivado: se muestra recién al intentar aplicar y se va solo al corregir.
    showRangeError: submitAttempted && rangeInvalid,
    // Hay algo para limpiar: aplicado, o escrito y todavía sin aplicar.
    canClear: hasActiveFilters(filters) || hasActiveFilters({ ...current, sort: filters.sort }),
    // Lo que se ve en los controles no es lo que muestra la grilla.
    dirty: nextBase !== base,
    update,
    discard,
    discardPanel,
    reject,
  };
}

export type CatalogDraft = ReturnType<typeof useCatalogDraft>;
