// El aspecto de los botones. Son clases y no un componente: también las llevan los enlaces.
// El ancho, el gap y el cursor (cargando, apagado) los pone quien las usa.

const SIZES = {
  // La tienda y los diálogos.
  md: 'h-12 px-6',
  // El panel.
  sm: 'h-11 px-5 whitespace-nowrap',
  // Al lado de otro control, donde el ancho es justo.
  xs: 'h-11 px-4 whitespace-nowrap',
};

// Los colores van por separado: con dos juegos en la misma lista, cuál gana depende del CSS.
const TONES = {
  primary: 'border-scaps-border-primary text-scaps-text-on-primary hover:bg-scaps-card-highlight',
  secondary:
    'border-scaps-border-input text-scaps-text-secondary hover:border-scaps-border-primary hover:bg-scaps-card-highlight hover:text-scaps-text-on-primary',
  // Lleno: es lo principal de la pantalla. En verde, como todo lo que carga o cambia un producto.
  edit: 'border-scaps-edit bg-scaps-edit text-scaps-page hover:border-scaps-edit/85 hover:bg-scaps-edit/85',
  editOutline: 'border-scaps-edit/60 text-scaps-edit hover:border-scaps-edit hover:bg-scaps-edit/10',
  // En amarillo: destacar.
  feature:
    'border-scaps-feature bg-scaps-feature text-scaps-page hover:border-scaps-feature/85 hover:bg-scaps-feature/85',
  // De contorno y no lleno: avisa, pero no invita a tocarlo.
  danger: 'border-scaps-danger/70 text-scaps-danger hover:border-scaps-danger hover:bg-scaps-danger/10',
  // Apagado, con aria-disabled.
  off: 'border-scaps-border text-scaps-text-annotation',
};

type ButtonSize = keyof typeof SIZES;
type ButtonTone = keyof typeof TONES;

/** Solo la forma, para el que tiene colores propios. */
export function buttonShapeClassName(size: ButtonSize = 'md'): string {
  return `flex items-center justify-center rounded-scaps border text-sm font-medium transition-colors ${SIZES[size]}`;
}

export function buttonClassName(tone: ButtonTone, size: ButtonSize = 'md'): string {
  return `${buttonShapeClassName(size)} ${TONES[tone]}`;
}
