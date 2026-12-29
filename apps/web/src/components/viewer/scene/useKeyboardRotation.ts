import { useRef, type ComponentRef, type KeyboardEvent } from 'react';
import type { OrbitControls } from '@react-three/drei';

// Un toque de flecha rota 15°.
const KEY_STEP = Math.PI / 12;
// Sin llegar a los polos: ahí la cámara se da vuelta.
const POLAR_MARGIN = 0.1;

/** Girar el modelo con las flechas. `controlsRef` y `handleDragStart` van en OrbitControls. */
export function useKeyboardRotation() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  // A dónde tiene que llegar el giro del teclado: los toques seguidos se suman acá.
  const keyGoal = useRef<{ azimuth: number; polar: number } | null>(null);

  function handleKeyDown(event: KeyboardEvent) {
    const controls = controlsRef.current;
    if (!controls) return;

    // Con la tecla mantenida el giro sale parejo desde donde está; los toques sueltos parten de la meta anterior.
    const goal = (!event.repeat && keyGoal.current) || { azimuth: controls.getAzimuthalAngle(), polar: controls.getPolarAngle() };

    // Mismo sentido que arrastrar hacia ese lado.
    if (event.key === 'ArrowLeft') goal.azimuth += KEY_STEP;
    else if (event.key === 'ArrowRight') goal.azimuth -= KEY_STEP;
    else if (event.key === 'ArrowUp') goal.polar = Math.min(Math.PI - POLAR_MARGIN, goal.polar + KEY_STEP);
    else if (event.key === 'ArrowDown') goal.polar = Math.max(POLAR_MARGIN, goal.polar - KEY_STEP);
    else return;

    keyGoal.current = goal;
    controls.setAzimuthalAngle(goal.azimuth);
    controls.setPolarAngle(goal.polar);
    // Con el foco en el visor, las flechas rotan el modelo en vez de mover la página.
    event.preventDefault();
  }

  // Un arrastre deja vieja la meta del teclado.
  function handleDragStart() {
    keyGoal.current = null;
  }

  return { controlsRef, handleKeyDown, handleDragStart };
}
