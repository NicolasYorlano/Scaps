// Los textos que se ven igual en varias pantallas.

/** El rótulo de un campo o de un dato. */
export const fieldLabelClassName = 'text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase';

/** Un enlace, o un botón que se ve como uno. */
export const textLinkClassName = 'text-scaps-text underline underline-offset-4 hover:text-scaps-text-secondary';

/** El mismo, para una acción suelta: más marcado y fácil de tocar. -my-3 py-3: 44 px de área táctil sin mover el texto. */
export const actionLinkClassName = `-my-3 py-3 font-medium whitespace-nowrap ${textLinkClassName}`;
