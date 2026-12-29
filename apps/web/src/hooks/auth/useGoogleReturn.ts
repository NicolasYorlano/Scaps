import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useApiAction } from '@/hooks/useApi';
import { api, sentence } from '@/lib/api';
import { forgetGoogleTrip, readGoogleReturn, type GoogleLogin } from '@/lib/auth/google';
import { useSessionStore, type AuthResult } from '@/stores/session-store';

/**
 * La vuelta de Google a /login: limpia la dirección, manda el código a la API e inicia la sesión.
 * `pending` dura hasta que algo falla: si sale bien, RequireGuest saca de la pantalla.
 */
export function useGoogleReturn(): { pending: boolean; error: string | null } {
  const { search } = useLocation();
  const navigate = useNavigate();
  const setSession = useSessionStore((s) => s.setSession);
  // Se lee una sola vez, antes de limpiar la dirección.
  const [answer] = useState(() => readGoogleReturn(search));

  const { run, error } = useApiAction((login: GoogleLogin) => api.post<AuthResult>('/auth/google', login));

  const handleReturn = useEffectEvent(async () => {
    if (answer === null) return;

    // Primero la dirección: sin el código, recargar no lo manda de nuevo. Y recupera a dónde iba la persona.
    if (search !== '') {
      forgetGoogleTrip();
      void navigate('/login', { replace: true, state: answer.redirect });
      return;
    }

    // Recién ahora el código: al iniciar la sesión, RequireGuest lee de la dirección a dónde seguir.
    if (answer.login === null) return;
    const result = await run(answer.login);
    if (result) setSession(result);
  });

  useEffect(() => {
    void handleReturn();
  }, [search]);

  // Cancelar en la página de Google no es un error.
  const invalid = answer !== null && answer.login === null && !answer.cancelled;

  return {
    pending: answer !== null && answer.login !== null && error === null,
    error: invalid ? 'No pudimos verificar tu cuenta de Google. Volvé a intentar.' : error && sentence(error.message),
  };
}
