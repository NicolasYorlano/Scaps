import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {LIST_TABS, adminListHref, type AdminList, type ListTab} from '@/lib/panel/admin-list';
import {SEARCH_MAX_LENGTH, SORT_OPTIONS, type CatalogSort} from '@/lib/catalog/catalog-filters';
import { focusField } from '@/lib/forms';

const SEARCH_ID = 'panel-search';
const SORT_ID = 'panel-sort';
// Lo que se espera desde la última tecla antes de buscar.
const SEARCH_DELAY_MS = 300;

// 16 px en el celular: con menos, iOS acerca la página al enfocar el campo.
const fieldClassName =
  'h-11 w-full min-w-0 rounded-scaps border border-scaps-border-input bg-scaps-sunken text-base text-scaps-text md:text-sm';

type Props = {
  /** Lo que se está viendo: sale de la URL. */
  list: AdminList;
  /** Cuántos hay en cada pestaña; null mientras no se sabe. */
  counts: Record<ListTab, number | null>;
  onChange: (next: AdminList, options?: { replace?: boolean }) => void;
};

/** Pestañas, buscador y orden del listado del panel. */
export default function AdminListToolbar({ list, counts, onChange }: Props) {
  // Lo escrito, que se adelanta a la URL. `sent` es lo último que se mandó a buscar: si la URL trae otra
  // cosa, cambió por afuera (Atrás, una pestaña) y el campo la sigue.
  const [text, setText] = useState(list.q);
  const [sent, setSent] = useState(list.q);
  const [seen, setSeen] = useState(list.q);
  if (list.q !== seen) {
    setSeen(list.q);
    if (list.q !== sent) {
      setSent(list.q);
      setText(list.q);
    }
  }

  const q = text.trim();

  function search(next: string) {
    setSent(next);
    // Toda la búsqueda es un solo paso del historial: Atrás la saca, no va letra por letra.
    onChange({ ...list, q: next, page: 1 }, { replace: list.q !== '' });
  }

  useEffect(() => {
    if (q === sent) return;
    const timer = setTimeout(() => search(q), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  });

  function clear() {
    setText('');
    search('');
    focusField(SEARCH_ID); // el botón desaparece
  }

  return (
    <div className="mt-4 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
      <nav aria-label="Qué productos ver">
        <ul className="flex flex-wrap gap-1">
          {LIST_TABS.map(({ value, label }) => {
            const active = value === list.tab;
            const count = counts[value];
            // Lo único de las pestañas que pide atención.
            const attention = value === 'reponer' && count !== null && count > 0;
            return (
              <li key={value} className="max-md:grow">
                <Link
                  to={adminListHref({ ...list, tab: value, page: 1 })}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-scaps border px-1.5 text-sm font-medium whitespace-nowrap transition-colors md:gap-2 md:px-3.5 ${active ? 'border-scaps-border-primary bg-scaps-card-highlight text-scaps-text' : 'border-transparent text-scaps-text-secondary hover:bg-scaps-card-highlight hover:text-scaps-text'}`}
                >
                  {label}
                  <span className={`tabular-nums ${attention ? 'text-scaps-warning' : 'text-scaps-text-muted'}`}>
                    {count}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div role="search" className="flex min-w-0 flex-col gap-3 md:flex-1 md:flex-row md:justify-end">
        <div className="relative min-w-0 md:max-w-72 md:flex-1">
          {/* Sin la "×" nativa: la propia se ve igual en todos los navegadores. */}
          <input
            id={SEARCH_ID}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Buscar por nombre"
            placeholder="Buscar por nombre"
            maxLength={SEARCH_MAX_LENGTH}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${fieldClassName} pl-3.5 placeholder:text-scaps-text-muted ${text ? 'pr-11' : 'pr-3.5'} [&::-webkit-search-cancel-button]:appearance-none`}
          />
          {text !== '' && (
            <button
              type="button"
              aria-label="Borrar la búsqueda"
              onClick={clear}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-scaps text-scaps-text-muted transition-colors hover:text-scaps-text"
            >
              <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-none stroke-current stroke-[1.5]">
                <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        <div className="relative">
          <label htmlFor={SORT_ID} className="sr-only">
            Ordenar por
          </label>
          <select
            id={SORT_ID}
            value={list.sort}
            onChange={(e) => onChange({ ...list, sort: e.target.value as CatalogSort, page: 1 }, { replace: true })}
            className={`${fieldClassName} cursor-pointer appearance-none truncate pr-9 pl-3.5`}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className="pointer-events-none absolute top-4 right-3.5 size-3 fill-none stroke-scaps-text-muted stroke-[1.5]"
          >
            <path d="M2.5 4.5L6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
