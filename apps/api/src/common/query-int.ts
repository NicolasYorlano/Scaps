import { Transform } from 'class-transformer';

// Number('') es 0: con @Type(() => Number), un parámetro vacío pasaría como un
// cero que nadie pidió. Acá solo se convierte un entero escrito con dígitos;
// cualquier otro valor queda como está y lo rechaza @IsInt.
export function QueryInt() {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^-?\d+$/.test(value) ? Number(value) : value,
  );
}
