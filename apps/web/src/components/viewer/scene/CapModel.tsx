import { useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Box3, Sphere, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import { useGltfScene } from './gltf-loader';

const MAX_ANISOTROPY = 8;
const TEXTURE_SLOTS = ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap'] as const;

/** La gorra, centrada y a la escala de las fotos. */
export default function CapModel({ url }: { url: string }) {
  const scene = useGltfScene(url);
  const gl = useThree((state) => state.gl);
  const group = useRef<Group>(null);

  // Como en las fotos: centrado y a escala de una esfera de radio 1.
  const fit = useMemo(() => {
    const sphere = new Box3().setFromObject(scene, true).getBoundingSphere(new Sphere());
    return { scale: 1 / sphere.radius, offset: sphere.center.negate() };
  }, [scene]);

  useLayoutEffect(() => {
    // Sin esto, costuras y bordados salen blandos cuando la tela se ve de costado.
    const anisotropy = Math.min(MAX_ANISOTROPY, gl.capabilities.getMaxAnisotropy());
    group.current?.traverse((object) => {
      const material = (object as Mesh).material as MeshStandardMaterial | undefined;
      if (!material) return;
      for (const slot of TEXTURE_SLOTS) {
        const texture = material[slot];
        if (texture && texture.anisotropy !== anisotropy) {
          texture.anisotropy = anisotropy;
          texture.needsUpdate = true;
        }
      }
    });
  }, [gl, scene]);

  // El encuadre va en grupos: el scene queda cacheado entre aperturas y no se le toca nada.
  return (
    <group ref={group} scale={fit.scale}>
      <group position={fit.offset}>
        <primitive object={scene} />
      </group>
    </group>
  );
}
