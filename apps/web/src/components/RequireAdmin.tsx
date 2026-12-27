import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useSessionStore } from '../stores/session-store';
import RequireAuth from './RequireAuth';

// RequireAuth más es_admin: sin sesión, al cerrarla o si no se pudo verificar,
// hace lo mismo que las otras rutas con sesión. Un usuario común va a la landing:
// no hay pantalla de "no tenés permiso", y /login lo rebotaría.
export default function RequireAdmin({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <RequireAuth keepOpen fallback={fallback}>
      <AdminOnly>{children}</AdminOnly>
    </RequireAuth>
  );
}

// Adentro de RequireAuth: se dibuja por primera vez con sesión, y ahí ya se sabe si es admin.
// Con la sesión vencida la pantalla sigue abierta: decide recién cuando alguien vuelve a ingresar.
function AdminOnly({ children }: { children: ReactNode }) {
  const denied = useSessionStore((s) => s.status === 'authenticated' && !s.user?.es_admin);
  if (denied) return <Navigate to="/" replace />;

  return children;
}
