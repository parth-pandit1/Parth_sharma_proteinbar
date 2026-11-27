import * as THREE from 'three';
import { BACK_IMG, FLAVOURS, FRONT_IMG } from '../data/flavours';

interface TexturePair {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
}

const texturePairCache = new Map<string, TexturePair>();
const rawImages = new Map<string, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = rawImages.get(src);
  if (existing && existing.complete) return Promise.resolve(existing);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        if (img.decode) await img.decode();
      } catch {
        // Fallback when decode rejects on already-ready image
      }
      rawImages.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function createTintedCanvasTexture(img: HTMLImageElement, tint: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || 738;
  canvas.height = img.naturalHeight || 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = tint === 'none' || !tint ? 'none' : tint;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function preloadPackAssets(onProgress?: (pct: number) => void): Promise<void> {
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    onProgress?.(15);
    const [frontImg, backImg] = await Promise.all([
      loadImage(FRONT_IMG),
      loadImage(BACK_IMG),
    ]);
    onProgress?.(55);

    for (let i = 0; i < FLAVOURS.length; i++) {
      const f = FLAVOURS[i];
      if (!texturePairCache.has(f.id)) {
        const front = createTintedCanvasTexture(frontImg, f.tint);
        const back = createTintedCanvasTexture(backImg, f.tint);
        texturePairCache.set(f.id, { front, back });
      }
      onProgress?.(55 + Math.round(((i + 1) / FLAVOURS.length) * 30));
    }

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    onProgress?.(100);
  })();

  return preloadPromise;
}

export function getPackTextures(flavourId: string): TexturePair | null {
  return texturePairCache.get(flavourId) ?? texturePairCache.get(FLAVOURS[0].id) ?? null;
}

export function disposePackTextures(): void {
  for (const pair of texturePairCache.values()) {
    pair.front.dispose();
    pair.back.dispose();
  }
  texturePairCache.clear();
  preloadPromise = null;
}
