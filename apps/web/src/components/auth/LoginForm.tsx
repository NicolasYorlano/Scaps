import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import FormAlert from '@/components/ui/FormAlert';
import ShowPasswordToggle from './ShowPasswordToggle';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { textLinkClassName } from '@/components/ui/text-styles';
import { useApiAction } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { withEmail } from '@/lib/auth/login-redirect';
import { emailError, focusField } from '@/lib/forms';
import { useSessionStore, type AuthResult } from '@/stores/session-store';

// En el orden de la pantalla: el foco va al primer campo con error.
const FIELDS = ['email', 'password'] as const;

type Props = {
  initialEmail?: string;
  /** Se suma al error de credenciales. */
  credentialsHelp?: string;
  /** Muestra "¿Olvidaste tu contraseña?". En el diálogo del panel no va: la del admin no se recupera por correo. */
  canRecover?: boolean;
  /** Lo que va debajo de Ingresar: crear una cuenta, o salir del panel. */
  children?: ReactNode;
};

/**
 * Email y contraseña, para la pantalla de ingreso y para el diálogo del panel. Al ingresar solo inicia
 * la sesión: RequireGuest saca de la pantalla y el diálogo se cierra.
 */
export default function LoginForm({ initialEmail = '', credentialsHelp, canRecover = false, children }: Props) {
  const setSession = useSessionStore((s) => s.setSession);
  const redirectState: unknown = useLocation().state;
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // Lo último que se envió: el 401 habla de ese par y de ningún otro.
  const [sent, setSent] = useState({ email: '', password: '' });

  const { run, loading, error } = useApiAction((email: string, password: string) =>
    api.post<AuthResult>('/auth/login', { email, password }),
  );

  // Derivados: se muestran recién al enviar y se van solos al corregir el campo.
  const errors = {
    email: emailError(email),
    password: password === '' ? 'Ingresá tu contraseña' : null,
  };
  const shown = submitAttempted ? errors : null;

  const credentialsError =
    error?.status === 401 && sent.email === email && sent.password === password
      ? error
      : null;
  const formError = error && error.status !== 401 ? error : null;

  // El mensaje del 401 está debajo de la contraseña: el foco va ahí.
  useEffect(() => {
    if (error?.status === 401) focusField('password');
  }, [error]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return; // el botón usa aria-disabled, que no frena el envío

    setSubmitAttempted(true);
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    setSent({ email, password });
    const result = await run(email, password);
    if (result) setSession(result);
  }

  return (
    // noValidate: los avisos los da el formulario, no el globo del navegador.
    <form noValidate className="mt-6 flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
      <TextField
        id="email"
        label="Email"
        type="email"
        required
        // "username" y no "email": el navegador lo empareja con la contraseña guardada.
        autoComplete="username"
        value={email}
        onChange={setEmail}
        error={shown?.email}
        invalid={credentialsError !== null}
      />

      {/* Login no indica cuál de los dos campos falló a propósito —
          el backend usa el mismo mensaje para email inexistente y
          contraseña incorrecta (así nadie averigua qué emails tienen cuenta). */}
      <TextField
        id="password"
        label="Contraseña"
        type={showPassword ? 'text' : 'password'}
        required
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        error={shown?.password ?? credentialsError?.message}
        errorHelp={credentialsError ? credentialsHelp : undefined}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <ShowPasswordToggle
            checked={showPassword}
            onChange={setShowPassword}
          />
          {canRecover && (
            // El mismo alto para el dedo que la casilla de al lado, con el mismo margen negativo.
            <Link
              to="/recuperar"
              state={withEmail(redirectState, email)}
              className={`-mb-3.5 py-3.5 text-xs whitespace-nowrap ${textLinkClassName}`}
            >
              ¿Olvidaste tu contraseña?
            </Link>
          )}
        </div>
      </TextField>

      {formError && <FormAlert messages={formError.messages} />}

      <SubmitButton loading={loading} loadingLabel="Ingresando…">
        Ingresar
      </SubmitButton>

      {children}
    </form>
  );
}
