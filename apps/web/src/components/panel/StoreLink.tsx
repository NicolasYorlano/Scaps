import type { ReactNode } from 'react';
import { Link } from 'react-router';
import ExternalIcon from '@/components/icons/ExternalIcon';

type Props = {
  to: string;
  className?: string;
  /** La flecha adelante, alineada con los otros íconos de un menú. */
  iconFirst?: boolean;
  children: ReactNode;
};

/** Enlace del panel a la tienda. En otra pestaña: el panel sigue abierto donde estaba, con lo que se esté cargando. */
export default function StoreLink({ to, className = '', iconFirst = false, children }: Props) {
  return (
    <Link to={to} target="_blank" className={`inline-flex items-center gap-1.5 ${className}`}>
      {iconFirst && <ExternalIcon className="size-4 shrink-0 text-scaps-text-secondary" />}
      {children}
      {!iconFirst && <ExternalIcon className="size-3.5 shrink-0" />}
      <span className="sr-only">(se abre en otra pestaña)</span>
    </Link>
  );
}
