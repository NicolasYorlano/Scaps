import { StrictMode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
// Fuentes servidas desde nuestro dominio, sin CDN externo.
// opsz: con el eje óptico, Bodoni engrosa sus trazos finos en tamaños chicos.
import '@fontsource-variable/bodoni-moda/opsz.css';
// La itálica la usa solo la barra en movimiento: el navegador la descarga donde aparece.
import '@fontsource-variable/bodoni-moda/opsz-italic.css';
import '@fontsource-variable/jost';
import './index.css';
import App from './App.tsx';
import { queryClient } from '@/lib/query-client';
import AppError from '@/pages/AppError.tsx';

// Las rutas siguen en App. El router se crea así, y no con <BrowserRouter>, porque useBlocker (avisar
// que hay cambios sin guardar) lo exige.
const router = createBrowserRouter([{ path: '*', element: <App />, errorElement: <AppError /> }]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
