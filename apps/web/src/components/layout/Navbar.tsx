import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import CartLink from './CartLink';
import NavLinks from './NavLinks';
import { useSessionStore } from '@/stores/session-store';
import logoUrl from '@/assets/logo.svg';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const userName = useSessionStore((s) =>
    s.status === 'authenticated' ? s.user?.nombre : undefined,
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      // El menú se desmonta: si el foco estaba adentro, vuelve al botón en vez de perderse.
      if (menuRef.current?.contains(document.activeElement)) menuButtonRef.current?.focus();
      setOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  function closeMenu() {
    setOpen(false);
  }

  return (
    <nav className="border-b border-scaps-border bg-scaps-nav px-6 py-4 lg:px-12">
      {/* Fila de 40 px: la barra mide lo mismo en todos los anchos. Los márgenes negativos dan
          44 px de área táctil sin agrandarla y dejan las rayitas del botón sobre el margen. */}
      <div className="mx-auto flex min-h-10 max-w-page items-center justify-between gap-4">
        <Link to="/" onClick={closeMenu} className="-my-2.5 shrink-0 py-2.5">
          <img src={logoUrl} alt="Scaps" className="h-6 w-auto max-w-35 md:h-7" />
        </Link>

        <ul className="hidden items-center gap-6 md:flex">
          <NavLinks onNavigate={closeMenu} showName />
          {/* Al final, después de la cuenta. El margen negativo deja el ícono a ras del
              borde, como las rayitas del menú en el celular. */}
          <li>
            <CartLink onNavigate={closeMenu} className="-mx-3" />
          </li>
        </ul>

        {/* Con el menú cerrado, el nombre a la vista es la única señal de que hay sesión. */}
        <div className="flex min-w-0 items-center gap-2 md:hidden">
          {userName && (
            <span
              className="truncate text-sm text-scaps-text-secondary"
              title={userName}
            >
              {userName}
            </span>
          )}
          {/* En la barra y no en el menú: el número se ve sin abrir nada. */}
          <CartLink onNavigate={closeMenu} />
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={open}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((v) => !v)}
            className="-my-0.5 -mr-3 flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-1.5"
          >
            <span className="h-0.5 w-5 bg-scaps-text" />
            <span className="h-0.5 w-5 bg-scaps-text" />
            <span className="h-0.5 w-5 bg-scaps-text" />
          </button>
        </div>
      </div>

      {open && (
        <ul ref={menuRef} className="mt-4 flex flex-col gap-5 md:hidden">
          <NavLinks onNavigate={closeMenu} showName={false} />
        </ul>
      )}
    </nav>
  );
}
