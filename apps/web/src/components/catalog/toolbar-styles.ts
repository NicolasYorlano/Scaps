// 16 px en el celular: con menos, iOS acerca la página al enfocar el campo.
export const fieldTextClassName = 'text-base md:text-sm';

// Caja con el rótulo adentro: el foco se dibuja en la caja, no en el control de adentro.
export const fieldBoxClassName = `flex h-11 items-center rounded-scaps border bg-scaps-sunken ${fieldTextClassName} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-scaps-text`;
