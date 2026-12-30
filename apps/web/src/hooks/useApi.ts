import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { api, toApiError, type ApiError } from '@/lib/api';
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

type Result<T> = {
  /** A qué llamada pertenece este resultado. */
  key: string;
  data: T | null;
  error: ApiError | null;
};

// Última respuesta buena de las rutas que la piden con `keep`: al volver a la
// pantalla se ve al instante, mientras se pide de nuevo. Solo para datos
// públicos: dura lo que la pestaña y no distingue sesiones.
const KEPT_MAX = 20;
const kept = new Map<string, unknown>();

function keepResponse(path: string, data: unknown) {
  kept.delete(path); // vuelve a entrar al final: la más vieja sale primero
  kept.set(path, data);
  const oldest = kept.keys().next().value;
  if (kept.size > KEPT_MAX && oldest !== undefined) kept.delete(oldest);
}

/** Corre `callback` una vez, cuando haya sesión: enseguida si ya la hay. Devuelve cómo dejar de esperar. */
function onceAuthenticated(callback: () => void): () => void {
  if (useSessionStore.getState().status === 'authenticated') {
    callback();
    return () => {};
  }
  const stop = useSessionStore.subscribe(({ status }) => {
    if (status !== 'authenticated') return;
    stop();
    callback();
  });
  return stop;
}

type QueryOptions = { keep?: boolean };

/**
 * Para LEER al entrar a una pantalla. Solo GET: adentro llama a api.get().
 *
 * Se dispara solo, no hay que invocarlo: al montar, cuando cambia `path` y
 * cuando llamás a `reload()` (útil para un botón de "Reintentar").
 *
 *   const { data, loading, error } = useApiQuery<Product[]>('/products');
 *
 * Dos detalles de implementación: la ruta va como string y no como función
 * (una función inline cambia de identidad en cada render y dispararía el
 * request para siempre), y `loading` es derivado en vez de un useState, así
 * cambiar de ruta no muestra por un instante los datos de la anterior.
 */
export function useApiQuery<T>(path: string, { keep = false }: QueryOptions = {}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);

  const key = `${attempt}|${path}`;

  useEffect(() => {
    // Descarta respuestas de una ruta que ya no se mira, y cubre el doble
    // montaje de StrictMode en desarrollo. El request igual sigue viajando:
    // cancelarlo es deuda técnica para después del MVP (docs/deuda-tecnica.md).
    let active = true;
    let stopWaiting = () => {};

    // useEffect no puede ser async: tiene que devolver la función de limpieza,
    // no una promesa. Por eso la async va adentro.
    async function load() {
      try {
        const data = await api.get<T>(path);
        if (keep) keepResponse(path, data);
        if (active) setResult({ key, data, error: null });
      } catch (e) {
        const error = toApiError(e);
        // La sesión venció: queda cargando y se vuelve a pedir solo al ingresar.
        if (error.status === 401) {
          if (active) stopWaiting = onceAuthenticated(() => void load());
          return;
        }
        // Lo guardado ya no existe en el servidor: se olvida, para que el 404 se vea.
        if (keep && error.status === 404) kept.delete(path);
        if (active) setResult({ key, data: null, error });
      }
    }

    void load();

    return () => {
      active = false;
      stopWaiting();
    };
  }, [path, key, keep]);

  const current = result?.key === key ? result : null;
  const remembered = keep ? ((kept.get(path) as T | undefined) ?? null) : null;
  const data = current?.data ?? remembered;
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  // Lo que se está mirando, para refresh.
  const live = useRef({ key, path });
  useLayoutEffect(() => {
    live.current = { key, path };
  }, [key, path]);
  const lastRefresh = useRef(0);

  // Vuelve a pedir lo mismo sin vaciar la pantalla. Devuelve si se pudo: si no, queda lo que había.
  const refresh = useCallback(() => {
    async function run(): Promise<boolean> {
      const id = ++lastRefresh.current;
      const { key, path } = live.current;
      // Dos seguidos pueden contestar al revés: vale el último. Y solo si se sigue mirando lo mismo.
      const settle = (next: Pick<Result<T>, 'data' | 'error'>) => {
        if (id === lastRefresh.current) setResult((prev) => (prev?.key === key ? { key, ...next } : prev));
      };

      try {
        settle({ data: await api.get<T>(path), error: null });
        return true;
      } catch (e) {
        const error = toApiError(e);
        if (error.status === 401) onceAuthenticated(() => void run());
        // Sin conexión o con el servidor caído no se sabe nada nuevo. Lo demás es una respuesta: ya no está.
        // El 429 tampoco dice nada del dato: solo que hubo muchos pedidos seguidos.
        const answered = error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 429;
        if (answered) settle({ data: null, error });
        return answered;
      }
    }

    return run();
  }, []);

  return {
    data,
    // Con algo guardado para mostrar, un fallo al volver a pedirlo no tapa la pantalla.
    error: data === null ? (current?.error ?? null) : null,
    loading: current === null && data === null,
    /** Lo último que llegó, aunque sea de otra ruta: sirve para no vaciar la pantalla mientras carga la nueva. */
    previousData: result?.data ?? null,
    reload,
    refresh,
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
