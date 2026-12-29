import { useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { MathUtils, OrthographicCamera, Vector4, type DirectionalLight, type Scene, type WebGLRenderer } from 'three';

// Relleno desde abajo: deja ver la gorra por dentro sin cambiar lo que se ve desde arriba.
const FILL_INTENSITY = 4;
// Cuánto tiene que verse el lado de abajo (luminancia mediana, de 0 a 1) y hasta cuánto se sube el relleno para llegar.
const FILL_TARGET = 0.025;
const FILL_MAX_BOOST = 4;
// Lado, en px, del cuadro con el que se mide.
const METER_SIZE = 32;

const toLinear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

/** Luminancia mediana del modelo visto desde abajo, ya con el tone mapping: lo que va a ver el usuario. */
function measureUnderside(gl: WebGLRenderer, scene: Scene): number {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.set(0, -4, 0);
  camera.up.set(0, 0, 1);
  camera.lookAt(0, 0, 0);

  // Un cuadro chico en una esquina del canvas; después se borra y se deja todo como estaba.
  const viewport = gl.getViewport(new Vector4());
  const scissor = gl.getScissor(new Vector4());
  gl.setViewport(0, 0, METER_SIZE, METER_SIZE);
  gl.setScissor(0, 0, METER_SIZE, METER_SIZE);
  gl.setScissorTest(true);
  gl.render(scene, camera);
  const side = Math.round(METER_SIZE * gl.getPixelRatio());
  const pixels = new Uint8Array(side * side * 4);
  const context = gl.getContext();
  context.readPixels(0, 0, side, side, context.RGBA, context.UNSIGNED_BYTE, pixels);
  gl.clear();
  gl.setScissorTest(false);
  gl.setScissor(scissor);
  gl.setViewport(viewport);

  const luminances: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    // Solo donde hay modelo: el fondo es transparente.
    if (pixels[i + 3] > 200) {
      luminances.push(0.2126 * toLinear(pixels[i]) + 0.7152 * toLinear(pixels[i + 1]) + 0.0722 * toLinear(pixels[i + 2]));
    }
  }
  luminances.sort((a, b) => a - b);
  return luminances.length > 0 ? luminances[luminances.length >> 1] : 1;
}

/** El relleno desde abajo. Mide cada modelo y, si es oscuro, lo sube: una gorra negra también se ve por dentro. */
export default function InteriorFill({ url }: { url: string }) {
  const get = useThree((state) => state.get);
  const light = useRef<DirectionalLight>(null);

  useLayoutEffect(() => {
    if (!light.current) return;
    const { gl, scene, invalidate } = get();

    light.current.intensity = FILL_INTENSITY;
    const median = measureUnderside(gl, scene);
    // En lo oscuro el tone mapping es cuadrático: para verse k veces más claro hace falta raíz de k de luz.
    const boost = MathUtils.clamp(Math.sqrt(FILL_TARGET / Math.max(median, 1e-5)), 1, FILL_MAX_BOOST);
    light.current.intensity = FILL_INTENSITY * boost;
    invalidate();
  }, [get, url]);

  return <directionalLight ref={light} position={[0, -1, 0]} intensity={FILL_INTENSITY} />;
}
