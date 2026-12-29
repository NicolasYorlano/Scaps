import { Link } from 'react-router';
import PopoverMenu, { menuItemClassName } from '@/components/ui/PopoverMenu';
import StoreLink from './StoreLink';
import { leaveSafely } from '@/hooks/panel/useUnsavedChanges';
import { useSessionStore } from '@/stores/session-store';
import logoUrl from '@/assets/logo.svg';

const linkClassName =
  '-my-3 py-3 text-sm font-medium text-scaps-text-secondary transition-colors hover:text-scaps-text';

function signOut() {
  leaveSafely(() => useSessionStore.getState().clearSession());
}

/** La barra del panel, en lugar de la de la tienda: sin catálogo ni carrito. */
export default function PanelBar() {
  const status = useSessionStore((s) => s.status);
  const user = useSessionStore((s) => s.user);

  return (
    <nav aria-label="Panel" className="border-b border-scaps-border bg-scaps-nav px-6 py-4 lg:px-12">
      {/* Con el alto de la barra de la tienda y el ancho del contenido del panel. */}
      <div className="mx-auto flex min-h-10 max-w-311 items-center justify-between gap-4">
        {/* Sin gap: el logo ya trae aire a su derecha. */}
        <Link to="/admin" className="-my-2.5 flex shrink-0 items-center py-2.5">
          <img src={logoUrl} alt="Scaps" className="h-6 w-auto max-w-35 md:h-7" />
          <span className="rounded-full border border-scaps-border-input px-2.5 py-0.5 text-[11px] font-medium tracking-wider text-scaps-text-secondary uppercase">
            Panel
          </span>
        </Link>

        {/* Mientras se verifica la sesión no se sabe qué va: aparece todo junto. */}
        {status !== 'checking' && (
          <>
            <ul className="hidden items-center gap-6 md:flex">
              <li>
                <StoreLink to="/" className={linkClassName}>
                  Ver la tienda
                </StoreLink>
              </li>
              {user && (
                <>
                  <li
                    className="max-w-56 truncate border-l border-scaps-border pl-6 text-sm text-scaps-text-muted"
                    title={user.nombre}
                  >
                    {user.nombre}
                  </li>
                  <li>
                    <button type="button" onClick={signOut} className={linkClassName}>
                      Cerrar sesión
                    </button>
                  </li>
                </>
              )}
            </ul>

            <PopoverMenu
              label="Menú"
              icon={
                <span aria-hidden="true" className="flex flex-col gap-1.5">
                  <span className="h-0.5 w-5 bg-scaps-text" />
                  <span className="h-0.5 w-5 bg-scaps-text" />
                  <span className="h-0.5 w-5 bg-scaps-text" />
                </span>
              }
              className="-my-0.5 -mr-3 md:hidden"
            >
              {user && (
                <li className="mb-1.5 truncate border-b border-scaps-border px-4 pt-1.5 pb-3 text-sm text-scaps-text-muted">
                  {user.nombre}
                </li>
              )}
              <li>
                <StoreLink to="/" className={menuItemClassName}>
                  Ver la tienda
                </StoreLink>
              </li>
              {user && (
                <li>
                  <button type="button" onClick={signOut} className={menuItemClassName}>
                    Cerrar sesión
                  </button>
                </li>
              )}
            </PopoverMenu>
          </>
        )}
      </div>
    </nav>
  );
}
