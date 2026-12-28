// Ingreso con Google: el viaje a su página y lo que trae la vuelta a /login.
// Vuelve con un código de un solo uso. Los datos de la persona los pide la API, con ese código.

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const STORAGE_KEY = 'scaps_google';

/** El navegador solo deja calcular la huella de la clave (crypto.subtle) en HTTPS o en localhost. */
export const GOOGLE_ENABLED = CLIENT_ID !== '' && window.isSecureContext;

/** Para el error de credenciales y el de email ya registrado: esa cuenta puede no tener contraseña. */
export const GOOGLE_HELP = GOOGLE_ENABLED ? 'Si alguna vez entraste con Google, usá ese botón.' : undefined;

/** Lo que hay que recordar mientras la persona está en la página de Google. */
type Trip = {
  /** Google lo devuelve igual. Si no coincide, la vuelta no es nuestra: puede ser un enlace que mete a la persona en una cuenta ajena. */
  state: string;
  /** Google recibe primero su huella y después, de la API, la clave: sin ella, un código robado no sirve. */
  verifier: string;
  /** A dónde iba la persona: el `state` de /login o /registro (ver login-redirect). */
  redirect: unknown;
};

/** El body de POST /auth/google. */
export type GoogleLogin = { code: string; code_verifier: string; redirect_uri: string };

type GoogleReturn = {
  /** Null si no hay con qué ingresar: canceló, o la vuelta no es válida. */
  login: GoogleLogin | null;
  cancelled: boolean;
  redirect: unknown;
};

/** Google exige que sea una de las autorizadas en su panel, exacta. */
function redirectUri(): string {
  return `${window.location.origin}/login`;
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function randomKey(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

/** Va a la página de Google, en esta misma pestaña. */
export async function goToGoogle(redirect: unknown): Promise<void> {
  const trip: Trip = { state: randomKey(), verifier: randomKey(), redirect };
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(trip.verifier));

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state: trip.state,
    code_challenge: toBase64Url(new Uint8Array(digest)),
    code_challenge_method: 'S256',
    // Sin esto, con una sola cuenta abierta entra directo: no se podría cambiar de cuenta.
    prompt: 'select_account',
  });

  // sessionStorage: sobrevive a la ida y vuelta, y cada pestaña tiene su viaje.
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
  window.location.assign(`${AUTH_URL}?${params}`);
}

/** Lo que trajo la vuelta de Google, o null si a /login se llegó de otra forma. */
export function readGoogleReturn(search: string): GoogleReturn | null {
  const params = new URLSearchParams(search);
  const code = params.get('code');
  const error = params.get('error');
  if (code === null && error === null) return null;

  const trip = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Trip | null;
  const valid = code !== null && trip !== null && params.get('state') === trip.state;

  return {
    login: valid ? { code, code_verifier: trip.verifier, redirect_uri: redirectUri() } : null,
    cancelled: error === 'access_denied',
    redirect: trip?.redirect ?? null,
  };
}

/** Cada viaje vale para una sola vuelta. */
export function forgetGoogleTrip(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}
