import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import googleLogo from '@/assets/google-g.png';
import { goToGoogle, GOOGLE_ENABLED } from '@/lib/auth/google';

// Si en este tiempo no se fue de la página (frenó la carga), se puede tocar de nuevo.
const RETRY_MS = 10_000;

/** "Continuar con Google" y su separador, debajo del botón de enviar de /login y /registro. */
export default function GoogleButton() {
  const redirectState: unknown = useLocation().state;
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!opening) return;
    const reset = () => setOpening(false);
    const timer = setTimeout(reset, RETRY_MS);
    // Al volver con Atrás, el navegador puede mostrar la página tal como había quedado.
    window.addEventListener('pageshow', reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pageshow', reset);
    };
  }, [opening]);

  function handleClick() {
    if (opening) return; // un doble clic no empieza dos viajes
    setOpening(true);
    void goToGoogle(redirectState);
  }

  if (!GOOGLE_ENABLED) return null;

  return (
    <>
      <div className="flex items-center gap-3 text-xs text-scaps-text-muted">
        <span className="h-px flex-1 bg-scaps-border" />
        {/* Una minúscula queda por debajo del centro del renglón: sube hasta las rayas. */}
        <span className="-translate-y-0.5">o</span>
        <span className="h-px flex-1 bg-scaps-border" />
      </div>

      <button
        type="button"
        aria-disabled={opening}
        onClick={handleClick}
        className={`flex h-12 items-center justify-center gap-2.5 rounded-scaps border border-google-border bg-google-fill px-6 text-sm font-medium text-google-text transition-colors hover:bg-scaps-card-highlight ${opening ? 'cursor-progress' : ''}`}
      >
        {opening ? (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
          />
        ) : (
          <img src={googleLogo} alt="" width={20} height={20} />
        )}
        {opening ? 'Abriendo Google…' : 'Continuar con Google'}
      </button>
    </>
  );
}
