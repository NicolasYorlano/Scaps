import { Link } from 'react-router';
import ListMessage from './ListMessage';
import { buttonClassName } from '@/components/ui/button';
import { LOW_STOCK_THRESHOLD } from '@/lib/catalog/low-stock';
import { adminListHref, type AdminList, type ListTab } from '@/lib/panel/admin-list';

const EMPTY_TAB: Record<Exclude<ListTab, 'todos'>, { title: string; text: string }> = {
  reponer: {
    title: 'No hay nada para reponer',
    text: `Todo lo que está a la venta tiene más de ${LOW_STOCK_THRESHOLD} unidades.`,
  },
  baja: { title: 'No hay productos de baja', text: 'Acá van a aparecer los que saques de la venta.' },
};

type Props = {
  list: AdminList;
  onClearSearch: () => void;
};

/** Una búsqueda sin resultados o una pestaña vacía. */
export default function EmptyList({ list, onClearSearch }: Props) {
  if (list.q !== '') {
    return (
      <ListMessage title={`No encontramos “${list.q}”`} text={list.tab === 'todos' ? undefined : 'Puede estar en otra pestaña.'}>
        <button type="button" onClick={onClearSearch} className={buttonClassName('secondary', 'sm')}>
          Borrar la búsqueda
        </button>
      </ListMessage>
    );
  }

  if (list.tab === 'todos') return null;

  return (
    <ListMessage {...EMPTY_TAB[list.tab]}>
      <Link to={adminListHref({ ...list, tab: 'todos', page: 1 })} className={buttonClassName('secondary', 'sm')}>
        Ver todos
      </Link>
    </ListMessage>
  );
}
