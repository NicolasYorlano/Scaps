// Los textos que se ven igual en varias pantallas.

/** El rótulo de un campo o de un dato. */
export const fieldLabelClassName = 'text-xs font-medium tracking-[0.06em] text-scaps-text-muted uppercase';

/** Un enlace, o un botón que se ve como uno. */
export const textLinkClassName = 'text-scaps-text underline underline-offset-4 hover:text-scaps-text-secondary';

// Para una acción suelta: más marcado y fácil de tocar. -my-3 py-3: 44 px de área táctil sin mover el texto.
const actionClassName = '-my-3 py-3 font-medium whitespace-nowrap';

/** El mismo, para una acción suelta. */
export const actionLinkClassName = `${actionClassName} ${textLinkClassName}`;

/** Una acción suelta que acompaña a un botón: en gris, así no le compite. */
export const quietLinkClassName = `${actionClassName} text-scaps-text-secondary underline underline-offset-4 hover:text-scaps-text`;

/** Un aviso en una caja, arriba de lo que explica. */
export const noticeBoxClassName =
  'rounded-scaps border border-scaps-border-input bg-scaps-card-highlight px-3.5 py-3 text-sm text-scaps-text';
