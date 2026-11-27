import { forwardRef, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLAVOURS } from '../data/flavours';
import { getPackTextures } from '../utils/textureCache';

export interface Pack3DProps {
  flavourId?: string;
  front?: string;
  back?: string;
  tint?: string;
  opacity?: number;
  desaturate?: number;
  idlePhase?: number;
  idleEnabled?: boolean;
  showShadow?: boolean;
  shadowOpacity?: number;
}

function createPillowedGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(1.0, 1.387, 32, 32);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x + 0.5;
    const v = y / 1.387 + 0.5;

    // Visible pouch spans roughly u in [0.184..0.817], v in [0.03..0.97]
    // Keep top/bottom crimp seals flat and pillow the center belly ~0.055
    const nx = Math.max(-1, Math.min(1, (u - 0.5) / 0.32));
    const ny = Math.max(-1, Math.min(1, (v - 0.5) / 0.41));

    const edgeCurve = Math.cos(nx * Math.PI * 0.5);
    const crimpTaper = Math.pow(Math.cos(ny * Math.PI * 0.5), 0.72);
    const bulge = 0.055 * edgeCurve * crimpTaper;

    // Subtle lateral foil curvature
    const subtleArch = 0.012 * (1 - nx * nx) * crimpTaper;
    pos.setZ(i, bulge + subtleArch);
  }

  geo.computeVertexNormals();
  return geo;
}

let sharedShadowTexture: THREE.CanvasTexture | null = null;
function getSoftShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTexture) return sharedShadowTexture;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.16)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  sharedShadowTexture = tex;
  return tex;
}

export const Pack3D = forwardRef<THREE.Group, Pack3DProps>(function Pack3D(
  {
    flavourId = 'salted-caramel',
    opacity = 1,
    desaturate = 0,
    idlePhase = 0,
    idleEnabled = true,
    showShadow = true,
    shadowOpacity = 0.34,
  },
  forwardedRef
) {
  const idleGroupRef = useRef<THREE.Group>(null);
  const frontMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const backMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const geometry = useMemo(() => createPillowedGeometry(), []);
  const shadowTex = useMemo(() => getSoftShadowTexture(), []);
  const textures = getPackTextures(flavourId) ?? getPackTextures(FLAVOURS[2].id);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  // Smooth tint color shift when desaturating distant side packs
  const tintColor = useMemo(() => {
    const v = 1 - desaturate * 0.16;
    return new THREE.Color(v, v, v);
  }, [desaturate]);

  useEffect(() => {
    if (frontMatRef.current && textures?.front) {
      frontMatRef.current.map = textures.front;
      frontMatRef.current.needsUpdate = true;
    }
    if (backMatRef.current && textures?.back) {
      backMatRef.current.map = textures.back;
      backMatRef.current.needsUpdate = true;
    }
  }, [textures]);

  useFrame(({ clock }) => {
    const g = idleGroupRef.current;
    if (!g) return;
    if (!idleEnabled) {
      g.position.y = THREE.MathUtils.lerp(g.position.y, 0, 0.12);
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, 0, 0.12);
      return;
    }
    const t = clock.getElapsedTime();
    g.position.y = Math.sin(t * 1.25 + idlePhase) * 0.028;
    g.rotation.z = Math.sin(t * 0.95 + idlePhase * 1.3) * THREE.MathUtils.degToRad(1.4);
  });

  const depthWrite = opacity >= 0.96;

  return (
    <group ref={forwardedRef}>
      <group ref={idleGroupRef}>
        {/* Front foil face */}
        <mesh geometry={geometry} position={[0, 0, 0.002]}>
          <meshPhysicalMaterial
            ref={frontMatRef}
            map={textures?.front ?? null}
            color={tintColor}
            metalness={0.56}
            roughness={0.28}
            clearcoat={0.95}
            clearcoatRoughness={0.16}
            envMapIntensity={1.2}
            transparent
            opacity={opacity}
            alphaTest={0.05}
            depthWrite={depthWrite}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Back foil face rotated PI on Y */}
        <mesh geometry={geometry} position={[0, 0, -0.002]} rotation={[0, Math.PI, 0]}>
          <meshPhysicalMaterial
            ref={backMatRef}
            map={textures?.back ?? null}
            color={tintColor}
            metalness={0.56}
            roughness={0.28}
            clearcoat={0.95}
            clearcoatRoughness={0.16}
            envMapIntensity={1.2}
            transparent
            opacity={opacity}
            alphaTest={0.05}
            depthWrite={depthWrite}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Soft blurred drop shadow behind / beneath pack */}
        {showShadow && (
          <mesh position={[0.04, -0.1, -0.14]} scale={[0.92, 1.48, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={shadowTex}
              transparent
              opacity={shadowOpacity * opacity}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  );
});
