import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { FLAVOURS } from '../data/flavours';
import { useStore } from '../store/useStore';
import { scrollState } from '../store/scrollState';
import { NextArrowIcon, PauseIcon, PlayIcon } from './Icons';

interface FloatingCutoutSpec {
  id: number;
  baseX: number;
  baseY: number;
  size: number;
  blur: number;
  rot: number;
  speed: number;
  phase: number;
  ampX: number;
  ampY: number;
}

const CUTOUT_SPECS: FloatingCutoutSpec[] = [
  { id: 0, baseX: 10.5, baseY: 16, size: 78, blur: 4.5, rot: -18, speed: 0.9, phase: 0.2, ampX: 10, ampY: 12 },
  { id: 1, baseX: 64.5, baseY: 14, size: 58, blur: 4, rot: 16, speed: 1.15, phase: 1.4, ampX: 8, ampY: 10 },
  { id: 2, baseX: 84.5, baseY: 16, size: 68, blur: 5, rot: 28, speed: 0.85, phase: 2.6, ampX: 12, ampY: 9 },
  { id: 3, baseX: 5.5, baseY: 72, size: 62, blur: 5.5, rot: -26, speed: 1.05, phase: 3.5, ampX: 9, ampY: 11 },
  { id: 4, baseX: 19.5, baseY: 86, size: 52, blur: 5, rot: 14, speed: 1.2, phase: 4.3, ampX: 7, ampY: 8 },
  { id: 5, baseX: 93.5, baseY: 60, size: 48, blur: 6, rot: -14, speed: 0.95, phase: 5.1, ampX: 8, ampY: 10 },
];

const HIT_ZONES = [
  { o: -3, left: '10.8%', top: '49%', w: '8.5%', h: '29%' },
  { o: -2, left: '22.4%', top: '46.5%', w: '9.5%', h: '32%' },
  { o: -1, left: '35.2%', top: '44%', w: '11%', h: '36%' },
  { o: 0, left: '50%', top: '41.8%', w: '13%', h: '45%' },
  { o: 1, left: '64.8%', top: '44%', w: '11%', h: '36%' },
  { o: 2, left: '77.6%', top: '46.5%', w: '9.5%', h: '32%' },
  { o: 3, left: '89.2%', top: '49%', w: '8.5%', h: '29%' },
];

const AUTOPLAY_MS = 3200;

export function HeroSection() {
  const activeFlavourIndex = useStore((s) => s.activeFlavourIndex);
  const flavourTransitionId = useStore((s) => s.flavourTransitionId);
  const autoplay = useStore((s) => s.autoplay);
  const loaderDone = useStore((s) => s.loaderDone);
  const setFlavourIndex = useStore((s) => s.setFlavourIndex);
  const nextFlavour = useStore((s) => s.nextFlavour);
  const prevFlavour = useStore((s) => s.prevFlavour);
  const toggleAutoplay = useStore((s) => s.toggleAutoplay);

  const current = FLAVOURS[activeFlavourIndex] ?? FLAVOURS[1];

  const [settledColor, setSettledColor] = useState(current.color);
  const [displayIndex, setDisplayIndex] = useState(activeFlavourIndex);
  const [autoplayProgress, setAutoplayProgress] = useState(0);
  const [cursorInfo, setCursorInfo] = useState<{
    x: number;
    y: number;
    active: boolean;
    overPack: boolean;
  }>({
    x: 0,
    y: 0,
    active: false,
    overPack: false,
  });

  const wipeRef = useRef<HTMLDivElement>(null);
  const prevTransitionIdRef = useRef(0);
  const titleContainerRef = useRef<HTMLDivElement>(null);
  const indexContainerRef = useRef<HTMLDivElement>(null);
  const cutoutRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sectionRef = useRef<HTMLElement>(null);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Feathered radial circle expansion on flavour change (matches f_081.png)
  useEffect(() => {
    if (flavourTransitionId === 0 || flavourTransitionId === prevTransitionIdRef.current) {
      return;
    }
    prevTransitionIdRef.current = flavourTransitionId;

    const targetColor = current.color;
    const targetIdx = activeFlavourIndex;

    if (wipeRef.current) {
      gsap.killTweensOf(wipeRef.current);
      if (reducedMotion) {
        gsap.set(wipeRef.current, { opacity: 0 });
        requestAnimationFrame(() => setSettledColor(targetColor));
      } else {
        wipeRef.current.style.background = `radial-gradient(circle, ${targetColor} 0%, ${targetColor} 68%, transparent 100%)`;
        gsap.fromTo(
          wipeRef.current,
          { scale: 0.05, opacity: 0.95 },
          {
            scale: 3.8,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.inOut',
            onComplete: () => {
              const latest = FLAVOURS[useStore.getState().activeFlavourIndex];
              setSettledColor(latest?.color ?? targetColor);
              if (wipeRef.current) gsap.set(wipeRef.current, { opacity: 0 });
            },
          }
        );
      }
    }

    if (reducedMotion) {
      requestAnimationFrame(() => setDisplayIndex(targetIdx));
      return;
    }

    const titleEl = titleContainerRef.current;
    const idxEl = indexContainerRef.current;

    if (titleEl) {
      const oldChars = titleEl.querySelectorAll('.hero-char');
      gsap.killTweensOf(oldChars);
      gsap.to(oldChars, {
        yPercent: -115,
        duration: 0.3,
        stagger: 0.012,
        ease: 'power3.in',
        onComplete: () => {
          setDisplayIndex(useStore.getState().activeFlavourIndex);
          requestAnimationFrame(() => {
            if (!titleContainerRef.current) return;
            const newChars = titleContainerRef.current.querySelectorAll('.hero-char');
            gsap.fromTo(
              newChars,
              { yPercent: 115 },
              { yPercent: 0, duration: 0.55, stagger: 0.02, ease: 'power3.out' }
            );
          });
        },
      });
    } else {
      requestAnimationFrame(() => setDisplayIndex(targetIdx));
    }

    if (idxEl) {
      const oldDigits = idxEl.querySelectorAll('.hero-digit');
      gsap.killTweensOf(oldDigits);
      gsap.to(oldDigits, {
        yPercent: -115,
        duration: 0.3,
        stagger: 0.025,
        ease: 'power3.in',
        onComplete: () => {
          requestAnimationFrame(() => {
            if (!indexContainerRef.current) return;
            const newDigits = indexContainerRef.current.querySelectorAll('.hero-digit');
            gsap.fromTo(
              newDigits,
              { yPercent: 115 },
              { yPercent: 0, duration: 0.55, stagger: 0.04, ease: 'power3.out' }
            );
          });
        },
      });
    }
  }, [flavourTransitionId, current.color, activeFlavourIndex, reducedMotion]);

  // Entrance title reveal once loader finishes
  useEffect(() => {
    if (!loaderDone || reducedMotion) return;
    if (titleContainerRef.current) {
      const chars = titleContainerRef.current.querySelectorAll('.hero-char');
      gsap.fromTo(
        chars,
        { yPercent: 115 },
        { yPercent: 0, duration: 0.85, stagger: 0.022, ease: 'expo.out', delay: 0.25 }
      );
    }
    if (indexContainerRef.current) {
      const digits = indexContainerRef.current.querySelectorAll('.hero-digit');
      gsap.fromTo(
        digits,
        { yPercent: 115, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.05, ease: 'expo.out', delay: 0.35 }
      );
    }
  }, [loaderDone, reducedMotion]);

  // Floating ingredient cutouts sine-bobbing RAF
  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) * 0.001;
      for (let i = 0; i < CUTOUT_SPECS.length; i++) {
        const el = cutoutRefs.current[i];
        const spec = CUTOUT_SPECS[i];
        if (!el) continue;
        const dx = Math.sin(t * spec.speed + spec.phase) * spec.ampX;
        const dy = Math.cos(t * spec.speed * 0.85 + spec.phase) * spec.ampY;
        const dr = Math.sin(t * 0.6 + spec.phase) * 5;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${spec.rot + dr}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  // Autoplay 3.2s timer + circular progress indicator
  useEffect(() => {
    if (!autoplay) return;
    let raf = 0;
    let cycleStart = performance.now();
    const loop = (now: number) => {
      const elapsed = now - cycleStart;
      if (elapsed >= AUTOPLAY_MS) {
        cycleStart = now;
        setAutoplayProgress(0);
        nextFlavour();
      } else {
        setAutoplayProgress(elapsed / AUTOPLAY_MS);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [autoplay, nextFlavour]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (useStore.getState().activeSection !== 'flavors') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextFlavour();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevFlavour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextFlavour, prevFlavour]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    scrollState.pointerX = nx;
    scrollState.pointerY = ny;
    setCursorInfo((prevCursor) => ({
      ...prevCursor,
      x: e.clientX,
      y: e.clientY,
      active: true,
    }));
  };

  const shownFlavour = FLAVOURS[displayIndex] ?? current;
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - (autoplay ? autoplayProgress : 0));

  return (
    <section
      id="flavors-section"
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        scrollState.hoveredOffset = null;
        scrollState.pointerX = 0;
        scrollState.pointerY = 0;
        setCursorInfo((c) => ({ ...c, active: false, overPack: false }));
      }}
      className="relative w-full h-screen min-h-[600px] overflow-hidden select-none"
      style={{ backgroundColor: settledColor }}
    >
      {/* Feathered Radial Expanding Circle Wipe Layer */}
      <div
        ref={wipeRef}
        className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[75vmax] h-[75vmax] rounded-full pointer-events-none will-change-transform opacity-0"
        style={{ zIndex: 1 }}
      />

      {/* Concentric Ripple Rings centered behind the middle pack */}
      <div
        className="absolute left-1/2 top-[43%] pointer-events-none"
        style={{ zIndex: 2 }}
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((ring) => (
          <div
            key={ring}
            className="hero-ripple absolute rounded-full"
            style={{
              width: '56vmin',
              height: '56vmin',
              border: '1.2px solid rgba(255, 255, 255, 0.22)',
              boxShadow:
                '0 0 36px 8px rgba(255, 255, 255, 0.08), inset 0 0 24px rgba(255, 255, 255, 0.05)',
              animationDelay: `${ring * -1.2}s`,
            }}
          />
        ))}
      </div>

      {/* Subtle Soft Center Halo */}
      <div
        className="absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-[52vw] h-[52vw] max-w-[740px] max-h-[740px] rounded-full pointer-events-none"
        style={{
          zIndex: 2,
          background:
            'radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 48%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Floating Blurred Cutouts */}
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 4 }} aria-hidden="true">
        {CUTOUT_SPECS.map((spec, idx) => {
          const shiftX = ((activeFlavourIndex * 7 + idx * 5) % 9) - 4;
          const shiftY = ((activeFlavourIndex * 5 + idx * 3) % 7) - 3;
          return (
            <div
              key={spec.id}
              ref={(el) => {
                cutoutRefs.current[idx] = el;
              }}
              className="absolute transition-[left,top,opacity] duration-900 ease-out"
              style={{
                left: `${spec.baseX + shiftX * 0.4}%`,
                top: `${spec.baseY + shiftY * 0.4}%`,
                width: `${spec.size}px`,
                height: `${spec.size * 1.32}px`,
                opacity: 0.54,
              }}
            >
              <img
                src={current.image}
                alt=""
                className="w-full h-full object-contain transition-[filter] duration-700"
                style={{
                  filter: `${current.tint !== 'none' ? current.tint + ' ' : ''}blur(${spec.blur}px)`,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Accessible Interactive Hit-Zones over the 7 Arc Packs */}
      <div className="hidden min-[900px]:block absolute inset-0" style={{ zIndex: 22 }}>
        {HIT_ZONES.map((zone) => {
          const targetIdx =
            (((activeFlavourIndex + zone.o) % FLAVOURS.length) + FLAVOURS.length) %
            FLAVOURS.length;
          const targetFlavour = FLAVOURS[targetIdx];
          return (
            <button
              key={zone.o}
              type="button"
              aria-label={
                zone.o === 0
                  ? `${targetFlavour.name} featured flavour`
                  : `Switch to ${targetFlavour.name}`
              }
              onMouseEnter={() => {
                scrollState.hoveredOffset = zone.o;
                setCursorInfo((c) => ({ ...c, overPack: true }));
              }}
              onMouseLeave={() => {
                if (scrollState.hoveredOffset === zone.o) scrollState.hoveredOffset = null;
                setCursorInfo((c) => ({ ...c, overPack: false }));
              }}
              onClick={() => {
                if (zone.o === 0) {
                  nextFlavour();
                } else {
                  setFlavourIndex(activeFlavourIndex + zone.o);
                }
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:outline-white/70 rounded-2xl"
              style={{
                left: zone.left,
                top: zone.top,
                width: zone.w,
                height: zone.h,
              }}
            />
          );
        })}
      </div>

      {/* Mobile 3-pack hit zones */}
      <div className="min-[900px]:hidden absolute inset-0" style={{ zIndex: 22 }}>
        {[-1, 0, 1].map((o) => {
          const targetIdx =
            (((activeFlavourIndex + o) % FLAVOURS.length) + FLAVOURS.length) % FLAVOURS.length;
          const targetFlavour = FLAVOURS[targetIdx];
          return (
            <button
              key={o}
              type="button"
              aria-label={`Select ${targetFlavour.name}`}
              onClick={() => (o === 0 ? nextFlavour() : setFlavourIndex(activeFlavourIndex + o))}
              className="absolute top-[42%] -translate-x-1/2 -translate-y-1/2 w-[26%] h-[40%] bg-transparent cursor-pointer"
              style={{ left: `${50 + o * 27}%` }}
            />
          );
        })}
      </div>

      {/* Bottom UI Overlay: Next Arrow Button, Giant Flavour Name, Outlined Index & Autoplay */}
      <div className="absolute inset-x-0 bottom-0 pointer-events-none" style={{ zIndex: 25 }}>
        <div className="flex justify-center mb-4 sm:mb-5">
          <button
            type="button"
            onClick={nextFlavour}
            aria-label="Next flavour"
            className="pointer-events-auto relative w-[44px] h-[44px] rounded-full bg-white text-[#111111] flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.14)] hover:scale-108 active:scale-95 transition-transform duration-200 cursor-pointer"
          >
            {autoplay && (
              <svg
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                viewBox="0 0 46 46"
              >
                <circle
                  cx="23"
                  cy="23"
                  r={ringRadius}
                  fill="none"
                  stroke="#111111"
                  strokeWidth="2"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                />
              </svg>
            )}
            <NextArrowIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="relative px-5 sm:px-10 pb-6 sm:pb-8 flex items-end justify-center">
          <div ref={titleContainerRef} className="overflow-hidden text-center" aria-live="polite">
            <h1 className="font-display text-[#111111] uppercase tracking-[-0.02em] leading-[0.95] text-[clamp(30px,5vw,76px)] whitespace-nowrap">
              {shownFlavour.name.split('').map((ch, idx) => (
                <span
                  key={`${shownFlavour.id}-${idx}`}
                  className="hero-char inline-block will-change-transform"
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </h1>
          </div>

          <div className="absolute right-5 sm:right-10 bottom-4 sm:bottom-6 flex flex-col items-end gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={toggleAutoplay}
              aria-pressed={autoplay}
              aria-label={autoplay ? 'Pause flavour autoplay' : 'Start flavour autoplay'}
              className="flex items-center gap-1.5 text-white/85 hover:text-white transition-colors cursor-pointer mb-0.5"
            >
              <span className="w-[18px] h-[18px] rounded-full border border-white/65 flex items-center justify-center">
                {autoplay ? (
                  <PauseIcon className="w-2.5 h-2.5" />
                ) : (
                  <PlayIcon className="w-2.5 h-2.5 translate-x-[0.5px]" />
                )}
              </span>
              <span className="font-mono-cap text-[10px] tracking-[0.12em] uppercase">
                AUTOPLAY
              </span>
            </button>

            <div ref={indexContainerRef} className="overflow-hidden leading-[0.82]">
              <div className="outlined-numeral font-display text-[clamp(58px,9.5vw,138px)] tracking-[-0.03em] select-none">
                {shownFlavour.index.split('').map((digit, idx) => (
                  <span
                    key={`${shownFlavour.index}-${idx}`}
                    className="hero-digit inline-block will-change-transform"
                  >
                    {digit}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Cursor Follower over Hero */}
      {!reducedMotion && cursorInfo.active && (
        <div
          className="hidden md:block fixed top-0 left-0 pointer-events-none z-40 rounded-full border border-white/75 transition-[width,height,background-color] duration-200"
          style={{
            width: cursorInfo.overPack ? '34px' : '12px',
            height: cursorInfo.overPack ? '34px' : '12px',
            backgroundColor: cursorInfo.overPack ? 'rgba(255,255,255,0.16)' : 'transparent',
            transform: `translate3d(${cursorInfo.x}px, ${cursorInfo.y}px, 0) translate(-50%, -50%)`,
          }}
          aria-hidden="true"
        />
      )}
    </section>
  );
}
