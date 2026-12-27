import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type ToggleEvent } from 'react';

type Props = {
  /** El nombre del botón, para un lector de pantalla. */
  label: string;
  /** Lo que se ve en el botón. */
  icon: ReactNode;
  className?: string;
  /** Los renglones: cada uno es un <li> con un enlace o un botón. */
  children: ReactNode;
};

const GAP = 4;

/** Para el enlace o el botón de cada renglón: a todo el ancho y con 44 px de alto. El color lo hereda del menú. */
export const menuItemClassName =
  'flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors hover:bg-scaps-border-row';

/** El próximo clic no hace nada, salvo sobre un botón o desde el teclado. */
function ignoreNextClick() {
  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };

  window.addEventListener(
    'click',
    (event) => {
      controller.abort();
      const onButton = event.target instanceof Element && event.target.closest('button') !== null;
      if (onButton || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    },
    options,
  );
  // Se arrastró en vez de tocar: no hubo clic, y el toque siguiente ya vale.
  window.addEventListener('pointerdown', () => controller.abort(), options);
}

/** Botón que abre un menú. Es el `popover` del navegador: se cierra con Esc o tocando afuera, y devuelve el foco. */
export default function PopoverMenu({ label, icon, className = '', children }: Props) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    // Va fijo en la pantalla: si la página se mueve, quedaría lejos de su botón.
    const close = () => menuRef.current?.hidePopover();
    // Tocar afuera solo lo cierra: en el listado, debajo siempre hay una fila, que abriría otro producto.
    function handlePointerDown({ target }: PointerEvent) {
      const inside = target instanceof Node && [menuRef, buttonRef].some(({ current }) => current?.contains(target));
      if (!inside) ignoreNextClick();
    }
    window.addEventListener('scroll', close);
    window.addEventListener('resize', close);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [open]);

  // Debajo del botón y alineado a su derecha; si no entra, arriba.
  function place({ newState, currentTarget: menu }: ToggleEvent<HTMLDivElement>) {
    const button = buttonRef.current;
    if (newState !== 'open' || !button) return;
    const { top, bottom, right } = button.getBoundingClientRect();
    menu.style.display = 'block'; // cerrado no tiene medidas
    const height = menu.offsetHeight;
    menu.style.display = '';
    const below = bottom + GAP;
    const fits = below + height <= window.innerHeight;
    menu.style.top = `${fits ? below : Math.max(GAP, top - GAP - height)}px`;
    menu.style.right = `${document.documentElement.clientWidth - right}px`;
  }

  // Tab ya recorre los renglones. Las flechas, sin esto, moverían la página.
  function handleKeyDown(event: KeyboardEvent) {
    const menu = menuRef.current;
    // Se le pregunta al menú y no al estado, que se entera un instante después de abrirse.
    if (!menu?.matches(':popover-open') || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    // Solo los que se ven: enfocar uno oculto no hace nada, y las flechas quedarían trabadas ahí.
    const items = Array.from(menu.querySelectorAll<HTMLElement>('a, button')).filter((item) => item.getClientRects().length > 0);
    const index = items.findIndex((item) => item === document.activeElement);
    const next = event.key === 'ArrowDown' ? index + 1 : index <= 0 ? items.length - 1 : index - 1;
    items[next % items.length]?.focus();
  }

  return (
    <div className={className} onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-label={label}
        className="flex size-11 items-center justify-center rounded-scaps text-scaps-text-secondary transition-colors hover:bg-scaps-border-row hover:text-scaps-text"
      >
        {icon}
      </button>
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        onBeforeToggle={place}
        onToggle={(event) => setOpen(event.newState === 'open')}
        // Elegir un renglón lo cierra.
        onClick={() => menuRef.current?.hidePopover()}
        className="inset-auto max-h-[calc(100dvh-0.5rem)] min-w-52 rounded-scaps border border-scaps-border-input bg-scaps-card-highlight py-1.5 text-scaps-text shadow-xl shadow-black/60"
      >
        <ul>{children}</ul>
      </div>
    </div>
  );
}
