import gsap from 'gsap';

export function flyPackToBasket(
  sourceEl: HTMLElement | null,
  imageSrc: string,
  tint: string,
  options?: { duration?: number; delay?: number; startWidth?: number }
): Promise<void> {
  return new Promise((resolve) => {
    const basketEl = document.getElementById('nav-basket-btn');
    if (!sourceEl || !basketEl) {
      resolve();
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      resolve();
      return;
    }

    const srcRect = sourceEl.getBoundingClientRect();
    const dstRect = basketEl.getBoundingClientRect();

    const width = options?.startWidth ?? Math.min(110, Math.max(64, srcRect.width));
    const height = width * 1.38;
    const startX = srcRect.left + srcRect.width / 2 - width / 2;
    const startY = srcRect.top + srcRect.height / 2 - height / 2;
    const endX = dstRect.left + dstRect.width / 2 - width / 2;
    const endY = dstRect.top + dstRect.height / 2 - height / 2;

    const clone = document.createElement('img');
    clone.src = imageSrc;
    clone.alt = '';
    clone.style.position = 'fixed';
    clone.style.left = `${startX}px`;
    clone.style.top = `${startY}px`;
    clone.style.width = `${width}px`;
    clone.style.height = `${height}px`;
    clone.style.objectFit = 'contain';
    clone.style.pointerEvents = 'none';
    clone.style.zIndex = '80';
    clone.style.willChange = 'transform, opacity';
    if (tint && tint !== 'none') {
      clone.style.filter = tint;
    }
    document.body.appendChild(clone);

    const dur = options?.duration ?? 0.72;
    const delay = options?.delay ?? 0;
    const dx = endX - startX;
    const dy = endY - startY;
    const ctrlX = dx * 0.45 - 50;
    const ctrlY = Math.min(-60, dy * 0.35 - 90);

    const state = { t: 0 };
    gsap.to(state, {
      t: 1,
      duration: dur,
      delay,
      ease: 'power2.inOut',
      onUpdate: () => {
        const t = state.t;
        const omt = 1 - t;
        // Quadratic Bezier arc toward basket
        const x = 2 * omt * t * ctrlX + t * t * dx;
        const y = 2 * omt * t * ctrlY + t * t * dy;
        const scale = 1 - 0.78 * t;
        const rot = 18 * Math.sin(t * Math.PI);
        const opacity = t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;
        clone.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rot}deg)`;
        clone.style.opacity = `${opacity}`;
      },
      onComplete: () => {
        clone.remove();
        resolve();
      },
    });
  });
}
