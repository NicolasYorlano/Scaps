// Lo que comparten los formularios.

// Más estricto que type="email", que acepta "juan@mail": el backend no.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailError(email: string): string | null {
  if (email === '') return 'Ingresá tu email';
  // Mismo texto que devuelve el backend para este caso.
  if (!EMAIL_PATTERN.test(email)) return 'El email no es válido';
  return null;
}

const MIN_PASSWORD_LENGTH = 8;

/** La regla de una contraseña que se elige: al crear la cuenta y al cambiarla. */
export const PASSWORD_HINT = `Mínimo ${MIN_PASSWORD_LENGTH} caracteres`;

export function newPasswordError(password: string): string | null {
  if (password.length >= MIN_PASSWORD_LENGTH) return null;
  return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
}

export function focusField(id: string, options?: FocusOptions): void {
  document.getElementById(id)?.focus(options);
}

/** Con pantalla táctil, un campo con foco deja abierto el teclado, que tapa media pantalla. */
export function isTouchScreen(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}
