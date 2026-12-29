import { useEffect, useRef } from 'react';
import { focusField } from '@/lib/forms';
import { LIST_TITLE_ID, rowLinkId, takeEdited } from '@/lib/panel/admin-list';
import type { ProductDetail } from '@/types/product';

/** A dónde va el foco en el listado: después de actuar sobre una fila, al volver de una edición y al cambiar de página. */
export function useRowFocus(rows: ProductDetail[] | null, page: number, dialogOpen: boolean) {
  // La fila sobre la que se actuó. Si con eso sale de esta vista (se repuso, se dio de baja), el foco
  // pasa a la que queda en su lugar en vez de perderse.
  const acted = useRef<{ index: number; rows: ProductDetail[] } | null>(null);
  useEffect(() => {
    if (dialogOpen || !rows || !acted.current || acted.current.rows === rows) return;
    const { index } = acted.current;
    acted.current = null;
    if (document.activeElement !== document.body) return;
    const next = rows[Math.min(index, rows.length - 1)];
    focusField(next ? rowLinkId(next.id) : LIST_TITLE_ID, { preventScroll: true });
  }, [dialogOpen, rows]);

  // De vuelta de una edición: su fila, a la vista y con el foco.
  useEffect(() => {
    if (!rows) return;
    const id = takeEdited();
    const link = id === null ? null : document.getElementById(rowLinkId(id));
    const row = link?.closest('li');
    // Si mientras cargaba ya se puso a buscar o a cambiar de vista, no se lo interrumpe.
    if (!link || !row || document.activeElement?.matches('main *')) return;
    row.scrollIntoView({ block: 'center' });
    link.focus({ preventScroll: true });
    // Hay varias con el mismo nombre y la misma foto: un momento de luz dice cuál era.
    row.animate({ backgroundColor: ['var(--color-scaps-border)', 'transparent'] }, { duration: 2000, easing: 'ease-in' });
  }, [rows]);

  // Otra página arranca desde arriba. Con Atrás, el navegador ya vuelve a donde estaba.
  const shownPage = useRef(page);
  useEffect(() => {
    if (shownPage.current === page) return;
    shownPage.current = page;
    window.scrollTo(0, 0);
    focusField(LIST_TITLE_ID, { preventScroll: true });
  }, [page]);

  /** Antes de cada acción. Sin `id` se hizo desde otro lado, y sin una fila en su lugar el foco pasa al título. */
  function rememberRow(id?: string) {
    if (rows) acted.current = { index: rows.findIndex((product) => product.id === id), rows };
  }

  return { rememberRow };
}
