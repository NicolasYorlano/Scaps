import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import AuthCard from '@/components/auth/AuthCard';
import FormAlert from '@/components/ui/FormAlert';
import GoogleButton from '@/components/auth/GoogleButton';
import LoginForm from '@/components/auth/LoginForm';
import Spinner from '@/components/ui/Spinner';
import { textLinkClassName } from '@/components/ui/text-styles';
import { useGoogleReturn } from '@/hooks/auth/useGoogleReturn';
import { usePageTitle } from '@/hooks/usePageTitle';
import { GOOGLE_HELP } from '@/lib/auth/google';
import { returnPath } from '@/lib/auth/login-redirect';
import { useSessionStore } from '@/stores/session-store';

export default function Login() {
  // La ruta a la que volver, si la hay (ver login-redirect); también viaja a /registro.
  const redirectState: unknown = useLocation().state;
  const fromCheckout = returnPath(redirectState) === '/pedido';
  const expired = useSessionStore((s) => s.expired);
  const google = useGoogleReturn();

  // Lo que falló con Google o, si el token venció a mitad de uso, por qué apareció esta pantalla.
  const alertMessage = google.error ?? (expired ? 'Tu sesión venció. Ingresá de nuevo para seguir.' : null);

  usePageTitle('Ingresar');

  useEffect(() => {
    // La SPA no vuelve sola arriba al cambiar de ruta: se llega, por ejemplo, desde el pie del carrito.
    window.scrollTo(0, 0);
  }, []);

  return (
    <AuthCard title="Ingresar">
      {google.pending ? (
        <p
          role="status"
          className="mt-6 flex items-center justify-center gap-2.5 py-3 text-sm text-scaps-text-secondary"
        >
          <Spinner />
          Ingresando con Google…
        </p>
      ) : (
        <>
          {alertMessage && (
            <div className="mt-6">
              <FormAlert messages={[alertMessage]} />
            </div>
          )}
          {/* Por qué está acá un visitante que tocó Finalizar compra. */}
          {fromCheckout && !alertMessage && (
            <p className="mt-3 text-sm text-scaps-text-secondary">
              Ingresá para finalizar tu compra. Tu carrito queda guardado.
            </p>
          )}

          <LoginForm credentialsHelp={GOOGLE_HELP}>
            <GoogleButton />

            <p className="text-center text-sm text-scaps-text-secondary">
              ¿No tenés cuenta?{' '}
              <Link to="/registro" state={redirectState} className={textLinkClassName}>
                Crear cuenta
              </Link>
            </p>
          </LoginForm>
        </>
      )}
    </AuthCard>
  );
}
