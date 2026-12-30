import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import AuthCard from '@/components/auth/AuthCard';
import { buttonClassName } from '@/components/ui/button';
import FormAlert from '@/components/ui/FormAlert';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { textLinkClassName } from '@/components/ui/text-styles';
import { useApiAction } from '@/hooks/useApi';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { stateEmail, withEmail } from '@/lib/auth/login-redirect';
import { emailError, focusField } from '@/lib/forms';

/** /recuperar: pide el email y manda el enlace para elegir una contraseña nueva. */
export default function Recuperar() {
  const redirectState: unknown = useLocation().state;
  const [email, setEmail] = useState(() => stateEmail(redirectState));
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // El email al que se pidió el enlace. Mientras hay uno, se ve "Revisá tu email".
  const [sentTo, setSentTo] = useState<string | null>(null);

  const { run, loading, error } = useApiAction(async (email: string) => {
    await api.post('/auth/forgot-password', { email });
    return true; // la API no devuelve nada, y run usa null para avisar que falló
  });

  usePageTitle(sentTo === null ? 'Recuperar contraseña' : 'Revisá tu email');

  useEffect(() => {
    window.scrollTo(0, 0);
    // El formulario desaparece: sin esto, el teclado y el lector de pantalla se quedan sin lugar.
    if (sentTo !== null) focusField('contenido', { preventScroll: true });
  }, [sentTo]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return; // el botón usa aria-disabled, que no frena el envío

    setSubmitAttempted(true);
    if (emailError(email)) {
      focusField('email');
      return;
    }

    if (await run(email)) setSentTo(email);
  }

  function handleRetry() {
    setSentTo(null);
    setSubmitAttempted(false); // que el campo no se marque en rojo mientras escribe el otro
    requestAnimationFrame(() => focusField('email'));
  }

  if (sentTo !== null) {
    return (
      <AuthCard title="Revisá tu email">
        {/* No dice si la cuenta existe: así nadie averigua qué emails están registrados. */}
        <div className="mt-3 flex flex-col gap-3 text-sm text-pretty text-scaps-text-secondary">
          <p>
            Si hay una cuenta con <strong className="font-medium wrap-break-word text-scaps-text">{sentTo}</strong>, te
            mandamos un enlace para elegir una contraseña nueva. Vale por 30 minutos.
          </p>
          <p>
            ¿No te llegó? Fijate en la carpeta de spam y que el email esté bien escrito. Si en 5 minutos no aparece,
            pedilo de nuevo.
          </p>
        </div>
        <div className="mt-6 flex flex-col gap-3">
          <Link to="/login" state={withEmail(redirectState, sentTo)} className={buttonClassName('primary')}>
            Volver a Ingresar
          </Link>
          <button type="button" onClick={handleRetry} className={buttonClassName('secondary')}>
            Probar con otro email
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="¿Olvidaste tu contraseña?">
      <p className="mt-3 text-sm text-pretty text-scaps-text-secondary">
        Escribí tu email y te mandamos un enlace para elegir una nueva.
      </p>

      <form noValidate className="mt-6 flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
        <TextField
          id="email"
          label="Email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={setEmail}
          error={submitAttempted ? emailError(email) : null}
        />

        {error && <FormAlert messages={error.messages} />}

        <SubmitButton loading={loading} loadingLabel="Enviando…">
          Enviar enlace
        </SubmitButton>

        <p className="text-center text-sm">
          <Link to="/login" state={withEmail(redirectState, email)} className={textLinkClassName}>
            Volver a Ingresar
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
