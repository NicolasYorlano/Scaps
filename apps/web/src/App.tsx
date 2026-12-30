import { useEffect } from 'react';
import { Routes, Route } from 'react-router';
import Navbar from '@/components/layout/Navbar';
import Marquee from '@/components/layout/Marquee';
import Footer from '@/components/layout/Footer';
import PanelBar from '@/components/panel/PanelBar';
import SlowServerNotice from '@/components/layout/SlowServerNotice';
import Toaster from '@/components/panel/Toaster';
import RequireAdmin from '@/components/auth/RequireAdmin';
import RequireAuth from '@/components/auth/RequireAuth';
import RequireGuest from '@/components/auth/RequireGuest';
import { focusField } from '@/lib/forms';
import { onTokenChange } from '@/lib/token';
import { useSessionStore } from '@/stores/session-store';
import Landing from '@/pages/Landing';
import Catalogo from '@/pages/Catalogo';
import Producto from '@/pages/Producto';
import Carrito from '@/pages/Carrito';
import Pedido from '@/pages/Pedido';
import Login from '@/pages/Login';
import Registro from '@/pages/Registro';
import Recuperar from '@/pages/Recuperar';
import Restablecer from '@/pages/Restablecer';
import Admin, { AdminSkeleton } from '@/pages/Admin';
import NuevoProducto, { NuevoProductoSkeleton } from '@/pages/NuevoProducto';
import EditarProducto, { EditarProductoSkeleton } from '@/pages/EditarProducto';
import Health from '@/pages/Health';
import Creditos from '@/pages/Creditos';
import NotFound from '@/pages/NotFound';

export default function App() {
  // Una sola vez al arrancar la app: si hay token en localStorage, confirma
  // contra /auth/me que sigue vivo antes de dar la sesión por buena.
  useEffect(() => {
    void useSessionStore.getState().hydrate();
    // Si otra pestaña ingresa o cierra sesión, esta la sigue.
    return onTokenChange((previousToken) => void useSessionStore.getState().hydrate(previousToken));
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-scaps-canvas">
      {/* Primer Tab de cada pantalla: saltea la barra. Solo se ve con el foco. */}
      <a
        href="#contenido"
        onClick={(e) => {
          e.preventDefault(); // sin cambiar la URL
          focusField('contenido');
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-scaps focus:bg-scaps-text focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-scaps-page"
      >
        Saltar al contenido
      </a>
      {/* El panel tiene su propia barra. */}
      <Routes>
        <Route path="/admin/*" element={<PanelBar />} />
        <Route path="*" element={<Navbar />} />
      </Routes>
      {/* La barra en movimiento va solo en el catálogo y la ficha. */}
      <Routes>
        <Route path="/catalogo" element={<Marquee />} />
        <Route path="/producto/:slug" element={<Marquee />} />
        <Route path="*" element={null} />
      </Routes>
      <div
        id="contenido"
        tabIndex={-1}
        className="flex flex-1 flex-col outline-none"
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/producto/:slug" element={<Producto />} />
          <Route
            path="/carrito"
            element={
              <RequireAuth showWhileChecking allowGuest>
                <Carrito />
              </RequireAuth>
            }
          />
          <Route
            path="/pedido"
            element={
              <RequireAuth showWhileChecking narrow>
                <Pedido />
              </RequireAuth>
            }
          />
          <Route
            path="/login"
            element={
              <RequireGuest>
                <Login />
              </RequireGuest>
            }
          />
          <Route
            path="/registro"
            element={
              <RequireGuest>
                <Registro />
              </RequireGuest>
            }
          />
          <Route
            path="/recuperar"
            element={
              <RequireGuest>
                <Recuperar />
              </RequireGuest>
            }
          />
          {/* Sin RequireGuest: el enlace del correo también se abre con la sesión iniciada. */}
          <Route path="/restablecer" element={<Restablecer />} />
          <Route
            path="/admin"
            element={
              <RequireAdmin fallback={<AdminSkeleton />}>
                <Admin />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/productos/nuevo"
            element={
              <RequireAdmin fallback={<NuevoProductoSkeleton />}>
                <NuevoProducto />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/productos/:id"
            element={
              <RequireAdmin fallback={<EditarProductoSkeleton />}>
                <EditarProducto />
              </RequireAdmin>
            }
          />
          <Route path="/health" element={<Health />} />
          <Route path="/creditos" element={<Creditos />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      {/* El pie es de la tienda; los avisos breves, del panel. */}
      <Routes>
        <Route path="/admin/*" element={<Toaster />} />
        <Route path="*" element={<Footer />} />
      </Routes>
      <SlowServerNotice />
    </div>
  );
}
