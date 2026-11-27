import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { FLAVOURS } from '../data/flavours';
import { useStore } from '../store/useStore';
import { scrollState } from '../store/scrollState';
import { Pack3D } from './Pack3D';

const SLOT_COUNT = 10; // 2x 5 flavours so modulo wrapping is seamless offscreen

function computeArcPose(rel: number, isMobile: boolean) {
  const absRel = Math.abs(rel);
  const spreadX = isMobile ? 1.12 : 1.13;
  const x = rel * spreadX + Math.sign(rel) * Math.pow(absRel, 1.35) * 0.04;
  const y = 0.34 - Math.pow(absRel, 1.48) * 0.095;
  const z = -absRel * 0.46;
  const rotY = -rel * 0.19;
  const rotZ = -rel * 0.045;
  const scale = 1.48 - absRel * 0.125;
  const opacity = THREE.MathUtils.clamp(1 - absRel * 0.125, 0.45, 1);
  const desaturate = THREE.MathUtils.clamp(absRel * 0.28, 0, 0.85);
  return { x, y, z, rotY, rotZ, scale, opacity, desaturate };
}

function getInsideRotY(p: number): number {
  if (p < 0.25) {
    const t = p / 0.25;
    return THREE.MathUtils.lerp(0.24, 1.32, t);
  }
  if (p < 0.55) {
    const t = (p - 0.25) / 0.3;
    return THREE.MathUtils.lerp(1.32, Math.PI + 0.14, t);
  }
  if (p < 0.8) {
    const t = (p - 0.55) / 0.25;
    return THREE.MathUtils.lerp(Math.PI + 0.14, Math.PI * 2 - 0.16, t);
  }
  const t = (p - 0.8) / 0.2;
  return THREE.MathUtils.lerp(Math.PI * 2 - 0.16, Math.PI * 2 + 1.45, t);
}

export function Carousel3D() {
  const activeFlavourIndex = useStore((s) => s.activeFlavourIndex);
  const loaderDone = useStore((s) => s.loaderDone);

  const rootGroupRef = useRef<THREE.Group>(null);
  const slotRefs = useRef<(THREE.Group | null)[]>([]);

  const animRef = useRef({
    currentFloat: 1,
    entrance: 0,
    centerOvershoot: 0,
    prevTargetMod: 1,
  });

  const hoverLiftRefs = useRef<number[]>(Array(SLOT_COUNT).fill(0));
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Sync store flavour index changes to monotonic float target
  useEffect(() => {
    const targetMod = activeFlavourIndex;
    const prevMod = animRef.current.prevTargetMod;
    if (targetMod === prevMod) return;

    let diff = targetMod - prevMod;
    if (diff > FLAVOURS.length / 2) diff -= FLAVOURS.length;
    if (diff < -FLAVOURS.length / 2) diff += FLAVOURS.length;

    scrollState.carouselTargetFloat += diff;
    animRef.current.prevTargetMod = targetMod;

    const dur = reducedMotion ? 0.25 : 0.9;
    gsap.killTweensOf(animRef.current, 'currentFloat,centerOvershoot');
    gsap.to(animRef.current, {
      currentFloat: scrollState.carouselTargetFloat,
      duration: dur,
      ease: 'power3.inOut',
    });

    if (!reducedMotion) {
      animRef.current.centerOvershoot = Math.sign(diff) * 0.22;
      gsap.to(animRef.current, {
        centerOvershoot: 0,
        duration: 0.95,
        ease: 'elastic.out(1, 0.65)',
      });
    }
  }, [activeFlavourIndex, reducedMotion]);

  // Entrance fan-out animation once loader finishes
  useEffect(() => {
    if (!loaderDone) return;
    if (reducedMotion) {
      animRef.current.entrance = 1;
      return;
    }
    animRef.current.entrance = 0;
    gsap.to(animRef.current, {
      entrance: 1,
      duration: 1.2,
      ease: 'expo.out',
      delay: 0.05,
    });
  }, [loaderDone, reducedMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const root = rootGroupRef.current;
    if (!root) return;

    const isVisible = scrollState.canvasOpacity > 0.01 && scrollState.insideExit < 0.98;
    root.visible = isVisible;
    if (!isVisible) return;

    // Pointer parallax only in Hero
    const parallaxFactor = reducedMotion ? 0 : Math.max(0, 1 - scrollState.heroToInside * 1.4);
    const targetRotY = scrollState.pointerX * 0.14 * parallaxFactor;
    const targetPosY = -scrollState.pointerY * 0.05 * parallaxFactor;
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetRotY, 1 - Math.exp(-8 * dt));
    root.position.y = THREE.MathUtils.lerp(root.position.y, targetPosY, 1 - Math.exp(-8 * dt));

    const maxVisRel = scrollState.isMobile ? 1.45 : 3.45;
    const currentFloat = animRef.current.currentFloat;
    const ent = animRef.current.entrance;
    const h2i = scrollState.heroToInside;
    const ins = scrollState.insideProgress;
    const ex = scrollState.insideExit;

    for (let i = 0; i < SLOT_COUNT; i++) {
      const slot = slotRefs.current[i];
      if (!slot) continue;

      let rel = (((i - currentFloat) % SLOT_COUNT) + SLOT_COUNT) % SLOT_COUNT;
      if (rel > SLOT_COUNT / 2) rel -= SLOT_COUNT;

      const absRel = Math.abs(rel);
      const isCenterSlot = absRel < 0.5;

      // Once inside Section 2, hide non-center packs completely
      if (absRel > maxVisRel || (h2i >= 0.85 && !isCenterSlot)) {
        slot.visible = false;
        continue;
      }
      slot.visible = true;

      const pose = computeArcPose(rel, scrollState.isMobile);

      // Staggered fan-out from center stacked position
      const staggerDelay = Math.min(absRel, 3) * 0.06;
      const localEnt = THREE.MathUtils.clamp((ent - staggerDelay) / (1 - staggerDelay), 0, 1);
      const easedEnt = 1 - Math.pow(1 - localEnt, 3);

      // Hover lift on side packs
      const isHovered =
        scrollState.hoveredOffset !== null &&
        Math.abs(rel - scrollState.hoveredOffset) < 0.45 &&
        !isCenterSlot &&
        h2i < 0.1;
      hoverLiftRefs.current[i] = THREE.MathUtils.lerp(
        hoverLiftRefs.current[i],
        isHovered ? 1 : 0,
        1 - Math.exp(-12 * dt)
      );
      const hoverLift = hoverLiftRefs.current[i];

      let x = pose.x * easedEnt;
      let y = THREE.MathUtils.lerp(0.28 - absRel * 0.02, pose.y, easedEnt) + hoverLift * 0.14;
      let z = THREE.MathUtils.lerp(-absRel * 0.12, pose.z, easedEnt) + hoverLift * 0.12;
      let rotY =
        pose.rotY * easedEnt +
        (isCenterSlot ? animRef.current.centerOvershoot : 0) +
        hoverLift * scrollState.pointerX * 0.18;
      let rotZ = pose.rotZ * easedEnt + hoverLift * (-Math.sign(rel) * 0.04);
      let rotX = 0;
      let scale = THREE.MathUtils.lerp(1.22, pose.scale, easedEnt) * (1 + hoverLift * 0.05);
      let opacity = pose.opacity * easedEnt;

      // Smoothly morph center pack into Section 2 pose and scrub across 4 steps
      if (h2i > 0.001) {
        if (isCenterSlot) {
          const targetX = scrollState.isMobile ? 0 : 0.42;
          const baseInsideY = scrollState.isMobile ? -0.44 : -0.02;
          const targetScale = scrollState.isMobile ? 1.62 : 2.34;
          const insideRotY = getInsideRotY(ins);
          const insideRotZ = -0.24 + Math.sin(ins * Math.PI * 1.5) * 0.045;
          const insideRotX = 0.08 + Math.cos(ins * Math.PI * 2) * 0.03;
          const insideY = baseInsideY + Math.sin(ins * Math.PI * 2) * 0.075;

          x = THREE.MathUtils.lerp(x, targetX, h2i);
          y = THREE.MathUtils.lerp(y, insideY, h2i) + ex * 3.8;
          z = THREE.MathUtils.lerp(z, 0.12, h2i);
          scale = THREE.MathUtils.lerp(scale, targetScale, h2i);
          rotY = THREE.MathUtils.lerp(rotY, insideRotY, h2i);
          rotZ = THREE.MathUtils.lerp(rotZ, insideRotZ, h2i);
          rotX = THREE.MathUtils.lerp(0, insideRotX, h2i);
          opacity *= Math.max(0, 1 - ex * 1.65);
        } else {
          y -= h2i * 1.35;
          z -= h2i * 0.85;
          opacity *= Math.max(0, 1 - h2i * 1.9);
        }
      }

      slot.position.set(x, y, z);
      slot.rotation.set(rotX, rotY, rotZ);
      slot.scale.setScalar(scale);

      const finalOpacity = opacity * scrollState.canvasOpacity;
      const desat = isCenterSlot && h2i > 0.2 ? pose.desaturate * (1 - h2i) : pose.desaturate;

      slot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const mat = mesh.material as THREE.MeshPhysicalMaterial | THREE.MeshBasicMaterial;
          if (!mat) return;
          if (mat.type === 'MeshBasicMaterial') {
            mat.opacity = 0.34 * finalOpacity;
          } else {
            mat.opacity = finalOpacity;
            mat.depthWrite = finalOpacity >= 0.96;
            const c = 1 - desat * 0.14;
            mat.color.setRGB(c, c, c);
          }
        }
      });
    }
  });

  return (
    <group ref={rootGroupRef}>
      {Array.from({ length: SLOT_COUNT }).map((_, i) => {
        const flavour = FLAVOURS[i % FLAVOURS.length];
        return (
          <group
            key={i}
            ref={(el) => {
              slotRefs.current[i] = el;
            }}
          >
            <Pack3D
              flavourId={flavour.id}
              idlePhase={i * 0.95}
              idleEnabled={!reducedMotion}
            />
          </group>
        );
      })}
    </group>
  );
}
