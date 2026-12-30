import { QueryClient } from '@tanstack/react-query';
import type { ApiError } from './api';

// Todo lo que falla es un ApiError: lo lanza lib/api.ts.
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
  }
}

/** Lo que se leyó de la API, en memoria: dura lo que la pestaña. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Un corte de un momento se vuelve a probar, a 1 y a 2 segundos. Un 404 no va a cambiar, y un 429 empeora.
      retry: (failures, { status }) => failures < 2 && (status === 0 || status >= 500),
      // Sin conexión falla y se ve el mensaje. Por defecto espera sin decir nada.
      networkMode: 'always',
      // Qué se pide de nuevo al volver a la pestaña lo decide cada pantalla (useTabReturn).
      refetchOnWindowFocus: false,
      // Cada respuesta es un objeto nuevo aunque diga lo mismo: así la reconocen CatalogCard y useRowFocus.
      structuralSharing: false,
    },
  },
});
