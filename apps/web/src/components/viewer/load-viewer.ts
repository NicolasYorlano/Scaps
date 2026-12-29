import { supportsWebGL } from '@/lib/webgl';

// Three.js y el visor pesan bastante: van en un archivo aparte, que no se baja hasta que hace falta.
export const loadViewer = () => import('./ModelViewer');

/** Va pidiendo el código del visor antes de abrirlo. Si falla, se reintenta al abrirlo. */
export function preloadViewer() {
  if (supportsWebGL()) loadViewer().catch(() => {});
}
