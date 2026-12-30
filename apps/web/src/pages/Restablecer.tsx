import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import AuthCard from '@/components/auth/AuthCard';
import ShowPasswordToggle from '@/components/auth/ShowPasswordToggle';
import { buttonClassName } from '@/components/ui/button';
import FormAlert from '@/components/ui/FormAlert';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { textLinkClassName } from '@/components/ui/text-styles';
import { useApiAction } from '@/hooks/useApi';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { focusField, newPasswordError, PASSWORD_HINT } from '@/lib/forms';
import { useSessionStore } from '@/stores/session-store';

/** /restablecer: a donde lleva el enlace del correo. El código viaja después del #, que no llega a ningún servidor. */
export default function Restablecer() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token') ?? '';
  // Otro enlace abierto en la misma pestaña solo cambia lo que sigue al #: con la key empieza de cero.
  return <NewPassword key={token} token={token} />;
}

function NewPassword({ token }: { token: string }) {
  const navigate = useNavigate();
  const clearSession = useSessionStore((s) => s.clearSession);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // El código se gasta al guardar y no al abrir la página: algunos filtros de correo abren los enlaces antes que la persona.
  const { run, loading, error } = useApiAction(async (password: string) => {
    await api.post('/auth/reset-password', { token, password });
    return true; // la API no devuelve nada, y run usa null para avisar que falló
  });
  const rejected = error?.status === 401;
  const dead = token === '' || rejected;

  usePageTitle(dead ? 'El enlace ya no sirve' : 'Contraseña nueva');

  useEffect(() => {
    if (!rejected) return;
    window.scrollTo(0, 0);
    // El formulario desaparece: sin esto, el teclado y el lector de pantalla se quedan sin lugar.
    focusField('contenido', { preventScroll: true });
  }, [rejected]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return; // el botón usa aria-disabled, que no frena el envío

    setSubmitAttempted(true);
    if (newPasswordError(password)) {
      focusField('password');
      return;
    }

    if (!(await run(password))) return;
    // El cambio cerró las sesiones de la cuenta. Si acá había una abierta, tampoco sirve más.
    clearSession();
    void navigate('/login', { replace: true, state: { passwordChanged: true } });
  }

  if (dead) {
    return (
      <AuthCard title="Este enlace ya no sirve">
        <p className="mt-3 text-sm text-pretty text-scaps-text-secondary">
          Cada enlace vale por 30 minutos y se usa una sola vez. Pedí otro y te lo mandamos por email.
        </p>
        <div className="mt-6 flex flex-col gap-4">
          <Link to="/recuperar" className={buttonClassName('primary')}>
            Pedir otro enlace
          </Link>
          <p className="text-center text-sm text-scaps-text-secondary">
            ¿Ya la cambiaste?{' '}
            <Link to="/login" className={textLinkClassName}>
              Ingresar
            </Link>
          </p>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Elegí una contraseña nueva">
      <form noValidate className="mt-6 flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
        <TextField
          id="password"
          label="Contraseña nueva"
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={submitAttempted ? newPasswordError(password) : null}
          hint={PASSWORD_HINT}
        >
          <ShowPasswordToggle checked={showPassword} onChange={setShowPassword} />
        </TextField>

        {error && <FormAlert messages={error.messages} />}

        <SubmitButton loading={loading} loadingLabel="Guardando…">
          Guardar contraseña
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
