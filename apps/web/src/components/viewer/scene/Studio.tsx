import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { NeutralToneMapping, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Cuánto se espera a que el navegador devuelva el contexto WebGL antes de dar el 3D por caído.
const CONTEXT_GRACE_MS = 3000;

/** La luz de estudio y el tone mapping de las fotos. El entorno se genera en el momento, sin bajar nada. */
function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);

  const environment = useMemo(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    return target;
  }, [gl]);

  useLayoutEffect(() => {
    const state = get();
    // R3F arranca en ACES, que agrisa los colores. Va acá y no en onCreated, que con el modelo en caché llega después de medir el relleno.
    state.gl.toneMapping = NeutralToneMapping;
    state.invalidate();
    return () => environment.dispose();
  }, [environment, get]);

  return <primitive object={environment.texture} attach="environment" />;
}

/** El estudio de las fotos. Si el navegador le saca WebGL a la página, lo rehace cuando vuelve o avisa que se perdió. */
export default function Studio({ onContextLost }: { onContextLost: () => void }) {
  const gl = useThree((state) => state.gl);
  // El entorno vive en la GPU: cada vez que vuelve el contexto WebGL hay que generarlo de nuevo.
  const [restores, setRestores] = useState(0);
  const notifyLost = useRef(onContextLost);

  useEffect(() => {
    notifyLost.current = onContextLost;
  }, [onContextLost]);

  useEffect(() => {
    const canvas = gl.domElement;
    let timer = 0;

    const giveUp = () => {
      // Con la pestaña oculta el navegador no devuelve el contexto: se sigue esperando.
      if (document.hidden) timer = window.setTimeout(giveUp, CONTEXT_GRACE_MS);
      else if (gl.getContext().isContextLost()) notifyLost.current();
    };
    const handleLost = () => {
      timer = window.setTimeout(giveUp, CONTEXT_GRACE_MS);
    };
    const handleRestored = () => {
      window.clearTimeout(timer);
      setRestores((count) => count + 1);
    };

    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      window.clearTimeout(timer);
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, [gl]);

  return <StudioEnvironment key={restores} />;
}
