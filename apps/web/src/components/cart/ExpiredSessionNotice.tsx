import { Link, useLocation } from 'react-router';
import { actionLinkClassName, noticeBoxClassName } from '@/components/ui/text-styles';
import { loginState } from '@/lib/auth/login-redirect';
import { useSessionStore } from '@/stores/session-store';

/** La sesión venció y después agregó algo: esto no es todo su carrito. */
export default function ExpiredSessionNotice() {
  const expired = useSessionStore((s) => s.status === 'anonymous' && s.expired);
  const location = useLocation();
  if (!expired) return null;

  return (
    <p className={`mt-6 ${noticeBoxClassName}`}>
      Tu sesión venció.{' '}
      {/* Al ingresar desde acá, vuelve acá. */}
      <Link to="/login" state={loginState(location)} className={actionLinkClassName}>
        Ingresá
      </Link>{' '}
      para ver también lo que ya tenías.
    </p>
  );
}
