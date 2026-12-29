import type { ReactNode } from 'react';
import DotsIcon from '@/components/icons/DotsIcon';
import EyeIcon from '@/components/icons/EyeIcon';
import PopoverMenu, { menuItemClassName } from '@/components/ui/PopoverMenu';
import StarIcon from '@/components/icons/StarIcon';
import StockIcon from '@/components/icons/StockIcon';
import StoreLink from './StoreLink';
import type { ProductDetail } from '@/types/product';

export type ProductAction = 'stock' | 'feature' | 'deactivate' | 'reactivate';

type Props = {
  product: ProductDetail;
  onAction: (action: ProductAction) => void;
  className?: string;
  /** En la edición: el stock ya tiene su campo, y Ver en la tienda va al lado del menú donde entra. */
  editing?: boolean;
  /** Renglones que van primero, si la pantalla suma alguno. */
  children?: ReactNode;
};

/** El menú ⋯ de un producto: todo lo que se hace sin entrar a editarlo. */
export default function ProductMenu({ product, onAction, className, editing = false, children }: Props) {
  const action = (name: ProductAction, label: string, icon: ReactNode, colorClassName = '') => (
    <button type="button" onClick={() => onAction(name)} className={`${menuItemClassName} ${colorClassName}`}>
      {icon}
      {label}
    </button>
  );

  return (
    <PopoverMenu
      label={`Más acciones de ${product.nombre}, ${product.slug}`}
      icon={<DotsIcon className="size-4" />}
      className={className}
    >
      {children}
      {!editing && <li>{action('stock', 'Cambiar stock', <StockIcon className="size-4 shrink-0 text-scaps-edit" />)}</li>}
      {/* Dado de baja no tiene ficha, y el contrato no deja destacarlo. */}
      {product.activo && (
        <li className={editing ? 'md:hidden' : ''}>
          <StoreLink to={`/producto/${product.slug}`} iconFirst className={menuItemClassName}>
            Ver en la tienda
          </StoreLink>
        </li>
      )}
      {product.activo && !product.destacado && <li>{action('feature', 'Destacar', <StarIcon className="size-4 shrink-0 text-scaps-feature" />)}</li>}
      <li className="mt-1.5 border-t border-scaps-border pt-1.5">
        {product.activo
          ? action('deactivate', 'Dar de baja', <EyeIcon off className="size-4 shrink-0" />, 'text-scaps-danger')
          : action('reactivate', 'Volver a poner a la venta', <EyeIcon className="size-4 shrink-0 text-scaps-edit" />)}
      </li>
    </PopoverMenu>
  );
}
