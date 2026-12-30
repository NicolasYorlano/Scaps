import { Transform } from 'class-transformer';

/** Juan@Mail.com y juan@mail.com son la misma casilla. Corre antes de validar. */
export function Lowercase(): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.toLowerCase() : value));
}
