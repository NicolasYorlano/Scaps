import { NavLink, useLocation } from 'react-router';
import { loginState } from '@/lib/auth/login-redirect';
import { useSessionStore } from '@/stores/session-store';

// Área táctil de 44 px de alto sin mover el texto: el ::after se estira sobre el <li>.
const touchTarget = 'after:absolute after:inset-x-0 after:-inset-y-2.5';

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? `border-b border-scaps-border-primary text-sm font-medium text-scaps-text ${touchTarget}`
    : `text-sm font-medium text-scaps-text-secondary transition-colors hover:text-scaps-text ${touchTarget}`;

type Props = {
  onNavigate: () => void;
  /** En el celular el nombre ya está en la barra y no se repite en el menú. */
  showName: boolean;
};

/** Los enlaces de la barra y la cuenta: los mismos en la fila de escritorio y en el menú del celular. */
export default function NavLinks({ onNavigate, showName }: Props) {
  const status = useSessionStore((s) => s.status);
  const user = useSessionStore((s) => s.user);
  const clearSession = useSessionStore((s) => s.clearSession);
  // La ruta a la que volver después de ingresar (ver login-redirect): el carrito, o la que ya
  // viaja entre /login, /registro y /recuperar.
  const location = useLocation();
  const redirectState: unknown = location.pathname === '/carrito' ? loginState(location) : location.state;

  return (
    <>
      <li className="relative">
        <NavLink to="/catalogo" className={navLinkClassName} onClick={onNavigate}>
          Catálogo
        </NavLink>
      </li>
      {status === 'authenticated' && user ? (
        <>
          {user.es_admin && (
            <li className="relative">
              <NavLink to="/admin" className={navLinkClassName} onClick={onNavigate}>
                Panel
              </NavLink>
            </li>
          )}
          {/* La raya separa la cuenta de la navegación y el gris dice que el nombre no es un
              enlace. Sin tope de largo en el registro: se corta con "…" para no romper la barra. */}
          {showName && (
            <li
              className="max-w-56 truncate border-l border-scaps-border pl-6 text-sm text-scaps-text-muted"
              title={user.nombre}
            >
              {user.nombre}
            </li>
          )}
          <li className="relative">
            <button
              type="button"
              onClick={() => {
                clearSession();
                onNavigate();
              }}
              className={`text-sm font-medium text-scaps-text-secondary transition-colors hover:text-scaps-text ${touchTarget}`}
            >
              Cerrar sesión
            </button>
          </li>
        </>
      ) : status === 'anonymous' ? (
        <>
          <li className="relative">
            <NavLink
              to="/login"
              state={redirectState}
              className={navLinkClassName}
              onClick={onNavigate}
            >
              Ingresar
            </NavLink>
          </li>
          <li className="relative">
            <NavLink
              to="/registro"
              state={redirectState}
              className={navLinkClassName}
              onClick={onNavigate}
            >
              Crear cuenta
            </NavLink>
          </li>
        </>
      ) : null}
    </>
  );
}
