import { getToken } from './token';
import { useRequestStore } from '@/stores/request-store';

// Único punto de paso de las llamadas a la API: ninguna pantalla escribe fetch().
// Las rutas van sin /api, porque VITE_API_URL ya lo incluye:
//   api.get('/health') → http://localhost:3000/api/health

// Heredamos de 'Error' (una clase nativa de JavaScript).
// Esto nos da funcionalidades base gratis y nos permite usar 'throw' para lanzar 
// esta clase como si fuera un error estándar del lenguaje.
/** `status` es el código HTTP, salvo 0: ahí el request nunca llegó al servidor. */
export class ApiError extends Error {
  readonly status: number;
  /** El `message` de NestJS puede venir como lista; acá están todos. */
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages[0] ?? 'Ocurrió un error inesperado.');
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

/** Lo que cae en un catch puede no ser un ApiError: así siempre hay uno para mostrar. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError(0, ['Ocurrió un error inesperado.']);
}

/** Los mensajes del backend llegan sin punto final: lo llevan cuando van junto a un texto propio. */
export function sentence(message: string): string {
  return /[.!?…]$/.test(message) ? message : `${message}.`;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

// Su 401 habla de la contraseña, de la cuenta de Google o del enlace del correo, no de la sesión: salen sin token.
const LOGIN_PATHS = ['/auth/login', '/auth/google', '/auth/reset-password'];

let handleSessionExpired = () => {};

/** Lo registra el store de sesión, que ya importa este archivo: importarlo desde acá sería un ciclo. */
export function onSessionExpired(handler: () => void): void {
  handleSessionExpired = handler;
}

function baseUrl(): string {
  const base = import.meta.env.VITE_API_URL;

  if (!base) {
    throw new ApiError(0, [
      'Falta configurar VITE_API_URL. Copiá apps/web/.env.example a apps/web/.env y volvé a levantar el frontend.',
    ]);
  }

  return base.replace(/\/+$/, ''); // tolera la barra final
}

function buildBody(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  // FormData va tal cual: el navegador le pone el boundary (uploads, Sprint 4).
  if (body instanceof FormData) return body;
  return JSON.stringify(body);
}

/** El body de la response no siempre es JSON: un 204 viene vacío y un 502 de Render viene en HTML. */
async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (text === '') return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/** Traduce el `{ statusCode, message, error }` de NestJS. */
function errorMessages(body: unknown, status: number): string[] {
  // Un 5xx trae el texto interno del servidor ("Internal server error"),
  // no uno para mostrar.
  if (status >= 500) {
    return [
      'Tuvimos un problema en el servidor. Volvé a intentar en un momento.',
    ];
  }

  if (typeof body === 'object' && body !== null && 'message' in body) {
    const { message } = body;

    if (Array.isArray(message)) {
      const texts = message.filter((m): m is string => typeof m === 'string');
      if (texts.length > 0) return texts;
    }

    if (typeof message === 'string' && message !== '') return [message];
  }

  return [`El servidor respondió con un error (${status}).`];
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const url = baseUrl() + path;
  const headers: Record<string, string> = {};

  const isLogin = LOGIN_PATHS.includes(path);

  // Casi todos los endpoints piden el token; los públicos lo ignoran.
  const token = isLogin ? null : getToken();
  if (token !== null) headers.Authorization = `Bearer ${token}`;

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  // Fuera del try: un JSON.stringify que falla es error del front, y adentro
  // quedaría disfrazado de "no se pudo conectar".
  const payload = buildBody(body);

  useRequestStore.getState().start();

  try {
    let res: Response;

    try {
      res = await fetch(url, { method, headers, body: payload });
    } catch {
      throw new ApiError(0, [
        'No pudimos conectar con el servidor. Revisá tu conexión y volvé a intentar.',
      ]);
    }

    const data = await readBody(res);

    // fetch no rechaza ante un 401 o un 409, solo si se cae la red: sin este
    // chequeo la pantalla sigue de largo con los datos en undefined.
    if (!res.ok) {
      if (res.status === 401 && !isLogin) {
        // Si mientras tanto se volvió a ingresar, el rechazado es el token anterior: la sesión sigue.
        if (getToken() === token) handleSessionExpired();
        throw new ApiError(401, ['Tu sesión venció. Ingresá de nuevo y volvé a intentar']);
      }
      throw new ApiError(res.status, errorMessages(data, res.status));
    }

    return data as T; // un 204 devuelve null
  } finally {
    useRequestStore.getState().finish();
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T = null>(path: string) => request<T>('DELETE', path),
};
