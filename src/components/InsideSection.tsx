import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { FLAVOURS, INSIDE_STEPS } from '../data/flavours';
import { useStore } from '../store/useStore';
import { scrollState } from '../store/scrollState';
import { BoltIcon, ClusterIcon, HeartIcon, LeafIcon } from './Icons';

interface BurstItem {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  size: number;
  rotStart: number;
  rotEnd: number;
  blur: number;
  speed: number;
}

const BURST_ITEMS: BurstItem[] = [
  { id: 0, startX: 46, startY: 42, endX: 28, endY: 36, size: 54, rotStart: -15, rotEnd: -42, blur: 1.5, speed: 1.1 },
  { id: 1, startX: 50, startY: 50, endX: 25, endY: 58, size: 60, rotStart: 12, rotEnd: -25, blur: 1, speed: 0.95 },
  { id: 2, startX: 52, startY: 58, endX: 33, endY: 78, size: 58, rotStart: -22, rotEnd: 18, blur: 1.2, speed: 1.15 },
  { id: 3, startX: 56, startY: 64, endX: 51, endY: 88, size: 66, rotStart: 18, rotEnd: -12, blur: 0.8, speed: 1.0 },
  { id: 4, startX: 60, startY: 62, endX: 73, endY: 82, size: 70, rotStart: -8, rotEnd: 24, blur: 1, speed: 1.05 },
  { id: 5, startX: 62, startY: 52, endX: 86, endY: 64, size: 74, rotStart: 14, rotEnd: -18, blur: 1.5, speed: 0.9 },
  { id: 6, startX: 61, startY: 42, endX: 89, endY: 36, size: 68, rotStart: -14, rotEnd: 20, blur: 1.8, speed: 1.2 },
  { id: 7, startX: 53, startY: 34, endX: 78, endY: 16, size: 56, rotStart: 22, rotEnd: -14, blur: 2.2, speed: 1.0 },
];

export function InsideSection({
  onSelectStep,
}: {
  onSelectStep?: (stepIdx: number) => void;
}) {
  const insideStep = useStore((s) => s.insideStep);
  const activeFlavourIndex = useStore((s) => s.activeFlavourIndex);
  const activeFlavour = FLAVOURS[activeFlavourIndex] ?? FLAVOURS[2];

  const sectionRef = useRef<HTMLElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const numeralRef = useRef<HTMLDivElement>(null);
  const burstRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevStepRef = useRef<number>(insideStep);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Masked headline slide-up + numeral transition whenever step changes
  useEffect(() => {
    const prev = prevStepRef.current;
    prevStepRef.current = insideStep;

    if (reducedMotion) return;

    if (headlineRef.current && prev !== insideStep) {
      const lines = headlineRef.current.querySelectorAll('.inside-line');
      gsap.killTweensOf(lines);
      gsap.fromTo(
        lines,
        { yPercent: 108, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.07, ease: 'power3.out' }
      );
    }

    if (numeralRef.current && prev !== insideStep) {
      gsap.killTweensOf(numeralRef.current);
      gsap.fromTo(
        numeralRef.current,
        { scale: 0.94, opacity: 0.12 },
        { scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' }
      );
    }
  }, [insideStep, reducedMotion]);

  // Continuous RAF updating background color blend, numeral parallax, and step 03/04 ingredient swirl
  useEffect(() => {
    let raf = 0;
    const cStart = new THREE_ColorHex(activeFlavour.color);
    const cGold = new THREE_ColorHex('#DEB66B');
    const cMid = new THREE_ColorHex('#9E7F4C');
    const cEnd = new THREE_ColorHex('#826640');

    const tick = () => {
      const p = scrollState.insideProgress;
      const h2i = scrollState.heroToInside;

      // Background color progression: activeFlavour -> #DEB66B -> #9E7F4C -> #826640
      if (bgLayerRef.current) {
        let r: number, g: number, b: number;
        if (p < 0.35) {
          const blendStart = Math.min(1, h2i * 0.45 + p / 0.35);
          [r, g, b] = lerpRGB(cStart, cGold, blendStart);
        } else if (p < 0.65) {
          [r, g, b] = lerpRGB(cGold, cMid, (p - 0.35) / 0.3);
        } else {
          [r, g, b] = lerpRGB(cMid, cEnd, (p - 0.65) / 0.35);
        }
        bgLayerRef.current.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
      }

      // Subtle parallax on giant outlined numeral behind pack
      if (numeralRef.current && !reducedMotion) {
        const shiftY = (p - 0.5) * -42;
        const shiftX = Math.sin(p * Math.PI) * -18;
        numeralRef.current.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0)`;
      }

      // Ingredient cutouts drift in & spiral outward around step 03 / 04 (p: 0.56 -> 0.94)
      const burstRaw = Math.max(0, Math.min(1, (p - 0.54) / 0.24));
      const burstFadeOut = p > 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.14) : 1;
      const burstAlpha = burstRaw * burstFadeOut;

      for (let i = 0; i < BURST_ITEMS.length; i++) {
        const el = burstRefs.current[i];
        const item = BURST_ITEMS[i];
        if (!el) continue;
        const prog = Math.min(1, burstRaw * item.speed);
        const eased = 1 - Math.pow(1 - prog, 3);
        const curX = item.startX + (item.endX - item.startX) * eased;
        const curY = item.startY + (item.endY - item.startY) * eased;
        const curRot = item.rotStart + (item.rotEnd - item.rotStart) * eased;
        el.style.left = `${curX}%`;
        el.style.top = `${curY}%`;
        el.style.opacity = `${(burstAlpha * 0.82).toFixed(3)}`;
        el.style.transform = `translate(-50%, -50%) scale(${(0.45 + 0.55 * eased).toFixed(3)}) rotate(${curRot.toFixed(1)}deg)`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeFlavour.color, reducedMotion]);

  const stepData = INSIDE_STEPS[insideStep] ?? INSIDE_STEPS[0];

  const renderIcon = (icon: 'leaf' | 'cluster' | 'heart' | 'bolt') => {
    switch (icon) {
      case 'leaf':
        return <LeafIcon className="w-[17px] h-[17px]" />;
      case 'cluster':
        return <ClusterIcon className="w-[17px] h-[17px]" />;
      case 'heart':
        return <HeartIcon className="w-[17px] h-[17px]" />;
      case 'bolt':
        return <BoltIcon className="w-[17px] h-[17px]" />;
    }
  };

  return (
    <section
      id="inside-section"
      ref={sectionRef}
      className="relative w-full h-screen min-h-[600px] overflow-hidden select-none"
      style={{ zIndex: 10 }}
    >
      {/* Dynamic Background Layer */}
      <div
        ref={bgLayerRef}
        className="absolute inset-0 transition-none"
        style={{ backgroundColor: activeFlavour.color }}
      />

      {/* Giant Outlined Numeral ("01".."04") Behind Pack */}
      <div
        className="hidden min-[900px]:flex absolute left-[56%] top-[51%] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{ zIndex: 11 }}
        aria-hidden="true"
      >
        <div
          ref={numeralRef}
          className="outlined-numeral-inside font-display text-[clamp(180px,22.5vw,340px)] leading-[0.84] tracking-[-0.04em] will-change-transform"
        >
          {stepData.index}
        </div>
      </div>

      {/* Swirl Cutouts Appearing on Step 03 / 04 */}
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 14 }} aria-hidden="true">
        {BURST_ITEMS.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              burstRefs.current[idx] = el;
            }}
            className="absolute opacity-0 will-change-transform"
            style={{
              width: `${item.size}px`,
              height: `${item.size * 1.25}px`,
            }}
          >
            <img
              src={activeFlavour.image}
              alt=""
              className="w-full h-full object-contain"
              style={{
                filter: `${activeFlavour.tint !== 'none' ? activeFlavour.tint + ' ' : ''}blur(${item.blur}px)`,
              }}
            />
          </div>
        ))}
      </div>

      {/* Foreground Content Grid */}
      <div
        className="relative w-full h-full px-6 sm:px-12 lg:px-16 pt-20 pb-8 flex flex-col min-[900px]:flex-row items-center min-[900px]:justify-between pointer-events-none"
        style={{ zIndex: 25 }}
      >
        {/* Left: Big 2-Line Headline */}
        <div
          ref={headlineRef}
          className="w-full min-[900px]:w-[38%] text-center min-[900px]:text-left mt-2 min-[900px]:mt-0"
          aria-live="polite"
        >
          <h2 className="font-display text-white uppercase tracking-[-0.025em] leading-[0.98] text-[clamp(26px,4.35vw,66px)]">
            {stepData.headline.map((line, i) => (
              <span key={`${stepData.index}-${i}`} className="block overflow-hidden">
                <span className="inside-line block will-change-transform">{line}</span>
              </span>
            ))}
          </h2>
        </div>

        {/* Right Edge: 4 Circular Step Buttons + Caption */}
        <div className="pointer-events-auto mt-auto min-[900px]:mt-0 flex flex-col items-center min-[900px]:items-end gap-3 min-[900px]:gap-0 self-center">
          <div className="flex flex-row min-[900px]:flex-col gap-[12px] sm:gap-[14px]">
            {INSIDE_STEPS.map((s, idx) => {
              const isActive = idx === insideStep;
              return (
                <button
                  key={s.index}
                  type="button"
                  aria-label={`Step ${s.index}: ${s.headline.join(' ')}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => onSelectStep?.(idx)}
                  className={`w-[40px] h-[40px] rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#111111] shadow-[0_4px_14px_rgba(0,0,0,0.12)] scale-105'
                      : 'bg-white/15 border border-white/60 text-white hover:bg-white/25'
                  }`}
                >
                  {renderIcon(s.icon)}
                </button>
              );
            })}
          </div>

          <p className="mt-2 min-[900px]:mt-5 text-center min-[900px]:text-right font-mono-cap text-[10px] uppercase tracking-[0.06em] leading-[1.45] text-white/90 max-w-[190px]">
            {stepData.caption[0]}
            <br />
            {stepData.caption[1]}
          </p>
        </div>
      </div>
    </section>
  );
}

class THREE_ColorHex {
  r: number;
  g: number;
  b: number;
  constructor(hex: string) {
    const clean = hex.replace('#', '');
    this.r = parseInt(clean.slice(0, 2), 16) || 0;
    this.g = parseInt(clean.slice(2, 4), 16) || 0;
    this.b = parseInt(clean.slice(4, 6), 16) || 0;
  }
}

function lerpRGB(a: THREE_ColorHex, b: THREE_ColorHex, t: number): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a.r + (b.r - a.r) * k),
    Math.round(a.g + (b.g - a.g) * k),
    Math.round(a.b + (b.b - a.b) * k),
  ];
}
