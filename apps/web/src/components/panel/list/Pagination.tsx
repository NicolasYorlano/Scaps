import { Link } from 'react-router';
import { buttonClassName } from '@/components/ui/button';
import { adminListHref, type AdminList } from '@/lib/panel/admin-list';

const linkClassName = `${buttonClassName('secondary', 'sm')} max-sm:flex-1`;
const offClassName = `${buttonClassName('off', 'sm')} max-sm:flex-1`;

type Props = {
  list: AdminList;
  lastPage: number;
  /** Cuáles se están viendo, y de cuántos. */
  label: string;
};

/** El pie del listado: cuáles se ven y cómo pasar de página. */
export default function Pagination({ list, lastPage, label }: Props) {
  return (
    <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p className="text-sm text-scaps-text-muted tabular-nums">{label}</p>
      {lastPage > 1 && (
        <nav aria-label="Páginas" className="flex gap-3 max-sm:w-full">
          {list.page > 1 ? (
            <Link to={adminListHref({ ...list, page: list.page - 1 })} className={linkClassName}>
              Anterior
            </Link>
          ) : (
            <span aria-disabled="true" className={offClassName}>
              Anterior
            </span>
          )}
          {list.page < lastPage ? (
            <Link to={adminListHref({ ...list, page: list.page + 1 })} className={linkClassName}>
              Siguiente
            </Link>
          ) : (
            <span aria-disabled="true" className={offClassName}>
              Siguiente
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
