import { create } from 'zustand';
import { api, onSessionExpired, toApiError, type ApiError } from '../lib/api';
import { clearToken, getToken, isTokenExpired, setToken } from '../lib/token';

// Mismo shape que UserResponse del backend (ver docs/contrato-api): es el
// objeto `user` que devuelven /auth/register, /auth/login, /auth/google y /auth/me.
export interface SessionUser {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  es_admin: boolean;
  creado_en: string;
  actualizado_en: string;
}

// Lo que devuelven /auth/register, /auth/login y /auth/google. Quien los llama le
// pasa esto tal cual a setSession cuando el backend responde bien.
export interface AuthResult {
  user: SessionUser;
  token: string;
}

type SessionStatus =
  | 'checking' // arrancando la app: hay que esperar a que hydrate() termine
  | 'authenticated'
  | 'anonymous';

type SessionStore = {
  user: SessionUser | null;
  status: SessionStatus;
  /** El token sigue guardado pero no se pudo verificar (sin red, servidor caído): se puede reintentar. */
  sessionError: ApiError | null;
  /** La última sesión terminó porque el token venció: el login, el carrito y el panel lo avisan. */
  expired: boolean;
  /** Login/registro exitoso: guarda el token y deja al usuario logueado. */
  setSession: (result: AuthResult) => void;
  /** Logout: no hay endpoint en el servidor (JWT sin estado), así que cerrar
   * sesión es solo borrar el token del cliente. */
  clearSession: () => void;
  /** El servidor rechazó el token (401) a mitad de uso: descarta la sesión. La llama lib/api. */
  expireSession: () => void;
  /** Al arrancar la app y cuando otra pestaña cambia el token: si hay uno guardado,
   * confirma con el servidor que sigue vivo antes de dar la sesión por buena.
   * `previousToken`: el que había antes de que la otra pestaña lo cambiara. */
  hydrate: (previousToken?: string | null) => Promise<void>;
};

export const useSessionStore = create<SessionStore>((set) => ({
  user: null,
  // Sin token guardado no hay nada que verificar: las rutas protegidas deciden de entrada.
  status: getToken() === null ? 'anonymous' : 'checking',
  sessionError: null,
  expired: false,

  setSession: ({ user, token }) => {
    setToken(token);
    set({ user, status: 'authenticated', sessionError: null, expired: false });
  },

  clearSession: () => {
    clearToken();
    set({ user: null, status: 'anonymous', sessionError: null, expired: false });
  },

  expireSession: () => {
    clearToken();
    set({ user: null, status: 'anonymous', sessionError: null, expired: true });
  },

  hydrate: async (previousToken = null) => {
    const token = getToken();

    if (token === null) {
      // Con un usuario en memoria, es otra pestaña que cerró la sesión.
      // O que descartó el token porque venció: acá también hay que volver a ingresar.
      const expired = previousToken !== null && isTokenExpired(previousToken);
      set((s) => ({ user: null, status: 'anonymous', sessionError: null, expired: s.expired || expired }));
      return;
    }

    // El usuario que había puede no ser el de este token: otra pestaña cambió de cuenta.
    set({ user: null, status: 'checking', sessionError: null });

    try {
      const user = await api.get<SessionUser>('/auth/me');
      // Un login o logout durante la espera deja vieja esta respuesta.
      if (getToken() !== token) return;
      set({ user, status: 'authenticated', expired: false });
    } catch (error) {
      // Con un 401 tampoco es el mismo: lib/api ya lo descartó con expireSession().
      if (getToken() !== token) return;
      // Sin 401 el token queda guardado: lo que falló es la verificación, y se anota.
      set({ user: null, status: 'anonymous', expired: false, sessionError: toApiError(error) });
    }
  },
}));

onSessionExpired(() => {
  const { status, expireSession } = useSessionStore.getState();
  // Sin sesión ni token no venció nada: es un pedido que salió después de cerrarla.
  if (status !== 'anonymous' || getToken() !== null) expireSession();
});
