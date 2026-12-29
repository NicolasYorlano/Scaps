import { Link, useLocation } from 'react-router';
import { catalogPath } from '@/lib/catalog/catalog-return';

/** Catálogo / el producto. Mientras carga, sin el nombre. */
export default function ProductBreadcrumb({ name }: { name?: string }) {
  // Vuelve al catálogo con la búsqueda desde la que se abrió la ficha.
  const catalog = catalogPath(useLocation().state);

  return (
    <nav aria-label="Migas de pan">
      <ol className="flex text-sm text-scaps-text-muted">
        {/* 44 px de área táctil, con el mismo ::after que los enlaces del navbar. */}
        <li className="relative shrink-0">
          <Link
            to={catalog}
            className="after:absolute after:inset-x-0 after:-inset-y-3 hover:text-scaps-text hover:underline"
          >
            Catálogo
          </Link>
        </li>
        {name && (
          <>
            <li aria-hidden="true" className="mx-2">
              /
            </li>
            {/* Una sola línea: el nombre completo ya está en el título. */}
            <li
              aria-current="page"
              className="min-w-0 truncate text-scaps-text-secondary"
            >
              {name}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
