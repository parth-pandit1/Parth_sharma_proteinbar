import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import { scrollState } from '../store/scrollState';
import { Carousel3D } from './Carousel3D';

function StageLighting() {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);

  useFrame(({ pointer }) => {
    if (dirLightRef.current) {
      const px = scrollState.pointerX || pointer.x;
      const py = scrollState.pointerY || pointer.y;
      dirLightRef.current.position.x = 2.6 + px * 1.4;
      dirLightRef.current.position.y = 3.2 + py * 1.1;
    }
  });

  return (
    <>
      <ambientLight intensity={0.44} />
      <directionalLight
        ref={dirLightRef}
        position={[2.6, 3.2, 4.5]}
        intensity={1.55}
        color="#fff9ef"
      />
      <directionalLight position={[-3.2, -1.5, 2.5]} intensity={0.46} color="#ffffff" />

      <Environment frames={1} resolution={256}>
        <color attach="background" args={['#f8f4ec']} />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[3, 4, 5]}
          scale={[6, 8, 1]}
          target={[0, 0, 0]}
          color="#fff7ea"
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[-4, 2, 4]}
          scale={[5, 6, 1]}
          target={[0, 0, 0]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          position={[0, -5, 3]}
          scale={[8, 4, 1]}
          target={[0, 0, 0]}
          color="#f4ead9"
        />
      </Environment>
    </>
  );
}

export function CanvasScene() {
  const loaderDone = useStore((s) => s.loaderDone);

  if (!loaderDone) return null;

  return (
    <div
      id="r3f-canvas-layer"
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 15 }}
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 6.4], fov: 36, near: 0.1, far: 50 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
      >
        <StageLighting />
        <Carousel3D />
      </Canvas>
    </div>
  );
}
