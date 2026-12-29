import type { ViewerFailure } from '@/hooks/viewer/useModelView';

// Los textos del visor, iguales en la landing, la ficha y el panel.

export const VIEWER_FAILURE_TEXT: Record<ViewerFailure, string> = {
  model: 'No pudimos cargar el modelo 3D. Probá de nuevo.',
  viewer: 'No pudimos cargar el visor 3D.',
  webgl: 'Tu navegador no puede mostrar el modelo 3D.',
};

/** Lo que oye un lector de pantalla. */
export const VIEWER_STATUS = { closed: '', loading: 'Cargando el modelo 3D…', '3d': 'Modelo 3D listo' };

/** La ayuda sobre el modelo: con el foco del teclado en el visor, se gira con las flechas. */
export function rotateHintText(viewerFocused: boolean): string {
  return viewerFocused ? 'Usá las flechas para rotar' : 'Arrastrá para rotar';
}
