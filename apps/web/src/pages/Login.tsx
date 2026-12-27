import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import FormAlert from '../components/FormAlert';
import LoginForm from '../components/LoginForm';
import { returnPath } from '../lib/login-redirect';
import { useSessionStore } from '../stores/session-store';

export default function Login() {
  // La ruta a la que volver, si la hay (ver login-redirect); también viaja a /registro.
  const redirectState: unknown = useLocation().state;
  const fromCheckout = returnPath(redirectState) === '/pedido';
  const expired = useSessionStore((s) => s.expired);

  useEffect(() => {
    // La SPA no vuelve sola arriba al cambiar de ruta: se llega, por ejemplo, desde el pie del carrito.
    window.scrollTo(0, 0);
    document.title = 'Ingresar | Scaps';
    return () => {
      document.title = 'Scaps';
    };
  }, []);

  return (
    <main className="flex flex-1 items-center justify-center bg-scaps-canvas px-6 py-12 lg:px-12">
      <div className="w-full max-w-110 rounded-scaps border border-scaps-border bg-scaps-card p-6 sm:p-8">
        <h1 className="font-display text-heading text-scaps-text">
          Ingresar
        </h1>

        {/* El token venció a mitad de uso: sin esto, la pantalla aparece sin explicación. */}
        {expired && (
          <div className="mt-6">
            <FormAlert messages={['Tu sesión venció. Ingresá de nuevo para seguir.']} />
          </div>
        )}
        {/* Lo mismo para un visitante que tocó Finalizar compra. */}
        {fromCheckout && !expired && (
          <p className="mt-3 text-sm text-scaps-text-secondary">
            Ingresá para finalizar tu compra. Tu carrito queda guardado.
          </p>
        )}

        <LoginForm>
          <p className="text-center text-sm text-scaps-text-secondary">
            ¿No tenés cuenta?{' '}
            <Link
              to="/registro"
              state={redirectState}
              className="text-scaps-text underline underline-offset-4 hover:text-scaps-text-secondary"
            >
              Crear cuenta
            </Link>
          </p>
        </LoginForm>
      </div>
    </main>
  );
}
