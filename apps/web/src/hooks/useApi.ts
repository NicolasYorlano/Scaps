import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, toApiError, type ApiError } from '@/lib/api';
import { queryClient } from '@/lib/query-client';
import { useSessionStore } from '@/stores/session-store';

// lib/api.ts sabe hablar con el backend, pero no sabe nada de React: devuelve
// una promesa y listo. La pantalla necesita otra cosa — saber si la llamada
// está en curso (para el spinner) y si falló (para el mensaje de error).
//
// Estos hooks son ese puente. Sin ellos, cada pantalla repetiría los mismos
// useState y el mismo try/catch. Son dos porque hay dos momentos distintos en
// los que se llama a la API:
//
//   useApiQuery  → al abrir la pantalla (leer)
//   useApiAction → cuando el usuario hace algo (mutaciones)

/** Lo que contestó el servidor: el dato, o por qué no lo da. */
type Answer<T> = { data: T; error: null } | { data: null; error: ApiError };

// Un 4xx también es una respuesta (ya no está, la ruta no es válida) y reemplaza lo que se sabía. El 401 y el
// 429 no dicen nada del dato, y sin conexión o con el servidor caído no se sabe nada nuevo: eso es un fallo.
async function read<T>(path: string): Promise<Answer<T>> {
  try {
    return { data: await api.get<T>(path), error: null };
  } catch (e) {
    const error = toApiError(e);
    const answered = error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 429;
    if (answered) return { data: null, error };
    throw error;
  }
}

type QueryOptions = {
  /**
   * Recuerda la última respuesta: al volver a la pantalla se ve al instante, mientras se pide de nuevo.
   * Solo para datos públicos: dura lo que la pestaña y no distingue sesiones.
   */
  keep?: boolean;
};

/**
 * Para LEER al entrar a una pantalla. Solo GET: adentro llama a api.get().
 *
 * Se dispara solo, no hay que invocarlo: al montar, cuando cambia `path` y
 * cuando llamás a `reload()` (útil para un botón de "Reintentar").
 *
 *   const { data, loading, error } = useApiQuery<Product[]>('/products');
 *
 * Por dentro es TanStack Query: qué se reintenta y qué no está en
 * lib/query-client.ts. Al salir de la pantalla el pedido no se cancela, a
 * propósito: con `keep`, lo que llegue queda guardado para la vuelta.
 */
export function useApiQuery<T>(path: string, { keep = false }: QueryOptions = {}) {
  const [endpoint, search = ''] = path.split('?');
  // keep va en la clave: sin él se arranca de cero, aunque otra pantalla tenga guardado lo mismo.
  const queryKey = [endpoint, search, { keep }];
  const { data: answer, error: failure, refetch } = useQuery({ queryKey, queryFn: () => read<T>(path), gcTime: keep ? Infinity : 0 });

  // La sesión venció: queda cargando y se vuelve a pedir solo al ingresar.
  const waiting = failure?.status === 401;
  const authenticated = useSessionStore((s) => s.status === 'authenticated');
  useEffect(() => {
    if (waiting && authenticated) void refetch();
  }, [waiting, authenticated, refetch]);

  const data = answer?.data ?? null;
  // Con algo para mostrar, un fallo al volver a pedirlo no tapa la pantalla.
  const error = answer ? answer.error : waiting ? null : failure;
  const loading = data === null && error === null;

  // El keepPreviousData de la librería se pierde si el pedido falla, y una sesión vencida vaciaría la pantalla.
  const [previousData, setPreviousData] = useState<T | null>(null);
  if (!loading && data !== previousData) setPreviousData(data);

  return {
    data,
    error,
    loading,
    /** Lo último que llegó, aunque sea de otra ruta: sirve para no vaciar la pantalla mientras carga la nueva. */
    previousData,
    /** Empieza de cero: vacía la pantalla y vuelve a pedir. */
    reload: () => {
      void queryClient.resetQueries({ queryKey, exact: true });
      setPreviousData(null);
    },
    /** Vuelve a pedir lo mismo sin vaciar la pantalla. Devuelve si el servidor contestó: si no, queda lo que había. */
    refresh: async () => (await refetch()).isSuccess,
  };
}

/**
 * Para MUTACIONES cuando el usuario hace algo: login, registro, agregar al
 * carrito, borrar una dirección. Sirve para cualquier método (post, patch,
 * put, delete) porque recibe la llamada ya armada.
 *
 * Al revés que useApiQuery, no se dispara solo: corre cuando llamás a `run()`,
 * normalmente desde un onSubmit o un onClick. `run` devuelve lo que respondió
 * la API, o null si falló — el error queda en `error`, listo para mostrar.
 *
 *   const { run, loading } = useApiAction((email: string, password: string) =>
 *     api.post<LoginResponse>('/auth/login', { email, password }),
 *   );
 */
export function useApiAction<Args extends unknown[], T>(action: (...args: Args) => Promise<T>) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function run(...args: Args): Promise<T | null> {
    setLoading(true);
    setError(null);

    try {
      return await action(...args);
    } catch (e) {
      setError(toApiError(e));
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { run, loading, error };
}
