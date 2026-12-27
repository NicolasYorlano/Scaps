import { useEffect, useEffectEvent } from 'react';

// Al cambiar de pestaña llegan los dos eventos, casi juntos: valen por uno.
const SAME_RETURN_MS = 1000;

/** Corre `callback` al volver a la pestaña o a la ventana. */
export function useTabReturn(callback: () => void): void {
  const onReturn = useEffectEvent(callback);

  useEffect(() => {
    let last = 0;
    function handleReturn() {
      const now = Date.now();
      if (document.visibilityState !== 'visible' || now - last < SAME_RETURN_MS) return;
      last = now;
      onReturn();
    }

    // focus cubre dos ventanas a la vista, una al lado de la otra.
    document.addEventListener('visibilitychange', handleReturn);
    window.addEventListener('focus', handleReturn);
    return () => {
      document.removeEventListener('visibilitychange', handleReturn);
      window.removeEventListener('focus', handleReturn);
    };
  }, []);
}
