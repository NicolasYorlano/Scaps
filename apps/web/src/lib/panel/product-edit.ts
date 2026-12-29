// La edición de un producto: lo que comparten su hook y su pantalla.

export const EDIT_TITLE_ID = 'edit-title';
export const EDIT_SAVE_ID = 'edit-save';

// Lo que se puede cambiar, por su campo en el contrato. La barra lo nombra así y en este orden.
const PART_NAMES = { nombre: 'nombre', descripcion: 'descripción', precio: 'precio', stock: 'stock', imagenes: 'fotos', glb_url: 'modelo 3D' };
export type Part = keyof typeof PART_NAMES;

const listFormat = new Intl.ListFormat('es-AR');

/** Los que están en `parts`, siempre en el orden de la barra. */
export function orderedParts(parts: Set<Part>): Part[] {
  return (Object.keys(PART_NAMES) as Part[]).filter((part) => parts.has(part));
}

/** "nombre, precio y fotos" */
export function partList(parts: Part[]): string {
  return listFormat.format(parts.map((part) => PART_NAMES[part]));
}
