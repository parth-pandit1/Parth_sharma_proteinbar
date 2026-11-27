import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE, formatINR } from '../config/site';
import { FLAVOURS, THEME } from '../data/flavours';
import { scheduleDrawerOpen, useStore } from '../store/useStore';
import { flyPackToBasket } from '../utils/flyToBasket';
import { CheckIcon, CloseIcon } from './Icons';

gsap.registerPlugin(ScrollTrigger);

const TRIANGLE_SLOTS = [
  { left: '53%', top: '26%', tilt: 2.5, floatPhase: 0.2 },
  { left: '34%', top: '63%', tilt: -3.5, floatPhase: 2.1 },
  { left: '72%', top: '63%', tilt: 3.0, floatPhase: 4.0 },
];

export function RangeSection() {
  const builderSlots = useStore((s) => s.builderSlots);
  const builderLatestPickId = useStore((s) => s.builderLatestPickId);
  const builderStatus = useStore((s) => s.builderStatus);
  const pickBuilderFlavour = useStore((s) => s.pickBuilderFlavour);
  const removeBuilderSlot = useStore((s) => s.removeBuilderSlot);
  const commitBuilderToCart = useStore((s) => s.commitBuilderToCart);
  const resetBuilderAfterAdded = useStore((s) => s.resetBuilderAfterAdded);

  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const slotPackRefs = useRef<(HTMLImageElement | null)[]>([]);
  const floatRefs = useRef<(HTMLDivElement | null)[]>([]);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Masked headline line reveal on scroll
  useEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      if (headlineRef.current) {
        const lines = headlineRef.current.querySelectorAll('.range-head-line');
        gsap.fromTo(
          lines,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.09,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 72%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Subtle idle sine float for placed packs inside the 3 triangle slots
  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) * 0.001;
      for (let i = 0; i < 3; i++) {
        const el = floatRefs.current[i];
        if (!el) continue;
        const spec = TRIANGLE_SLOTS[i];
        const dy = Math.sin(t * 1.45 + spec.floatPhase) * 6;
        const dr = Math.cos(t * 1.1 + spec.floatPhase) * 1.8;
        el.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) rotate(${(spec.tilt + dr).toFixed(2)}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  // Count how many times each flavour appears in the 3 slots
  const flavourCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const id of builderSlots) {
      if (id) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [builderSlots]);

  const filledCount = builderSlots.filter(Boolean).length;
  const isComplete = filledCount === 3;
  const latestFlavour = FLAVOURS.find((f) => f.id === builderLatestPickId);
  const glowColor = latestFlavour ? latestFlavour.glow : THEME.neutralGlow;

  const handleAddToCart = () => {
    if (!isComplete || builderStatus === 'added') return;

    // Launch flying curved clones for all 3 packs before resetting slots
    const animations: Promise<void>[] = [];
    for (let i = 0; i < 3; i++) {
      const fId = builderSlots[i];
      const f = FLAVOURS.find((item) => item.id === fId);
      const imgEl = slotPackRefs.current[i];
      if (f && imgEl) {
        animations.push(
          flyPackToBasket(imgEl, f.image, f.tint, {
            duration: 0.88,
            delay: i * 0.08,
            startWidth: 112,
          })
        );
      }
    }

    commitBuilderToCart();
    scheduleDrawerOpen(960);

    Promise.all(animations).finally(() => {
      // Wait 1.8s in "Added to cart" mint state then reset
      setTimeout(() => {
        resetBuilderAfterAdded();
      }, 1800);
    });
  };

  return (
    <section
      id="range-section"
      ref={sectionRef}
      className="relative w-full min-h-screen flex items-center py-24 sm:py-28 px-5 sm:px-9 lg:px-12 overflow-hidden select-none"
      style={{ backgroundColor: THEME.dark, zIndex: 20 }}
    >
      <div className="w-full max-w-[1380px] mx-auto grid grid-cols-1 min-[900px]:grid-cols-12 gap-12 min-[900px]:gap-6 items-center">
        {/* Left Column: Headline, 5 Swatches, CTA */}
        <div className="min-[900px]:col-span-6 flex flex-col items-start">
          <h2
            ref={headlineRef}
            className="font-display text-white uppercase tracking-[-0.025em] leading-[1.06] text-[clamp(30px,4.35vw,64px)]"
          >
            <span className="block overflow-hidden">
              <span className="range-head-line block will-change-transform">BUILD YOUR</span>
            </span>
            <span className="block overflow-hidden">
              <span className="range-head-line flex items-center flex-wrap will-change-transform">
                <span className="inline-flex items-center justify-center bg-white text-[#090A0F] rounded-[9px] px-[0.26em] py-[0.02em] mr-[0.22em] leading-[0.95]">
                  {SITE.bundle.size}
                </span>
                <span>PACK &amp;</span>
              </span>
            </span>
            <span className="block overflow-hidden">
              <span className="range-head-line block will-change-transform">
                SAVE {formatINR(SITE.bundle.saving)}
              </span>
            </span>
          </h2>

          {/* 5 Flavour Picker Swatches */}
          <div
            role="group"
            aria-label="Choose 3 bars for your pack"
            className="mt-8 sm:mt-10 grid grid-cols-5 gap-2.5 sm:gap-3.5 w-full max-w-[460px]"
          >
            {FLAVOURS.map((flavour) => {
              const count = flavourCounts.get(flavour.id) ?? 0;
              const disabled = isComplete || builderStatus === 'added';
              return (
                <button
                  key={flavour.id}
                  type="button"
                  onClick={() => pickBuilderFlavour(flavour.id)}
                  disabled={disabled}
                  aria-label={`Add ${flavour.name} to 3-pack (${count} selected)`}
                  className={`group flex flex-col items-center focus-visible:outline-2 focus-visible:outline-white/70 rounded-xl ${
                    disabled ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <div
                    className={`relative w-full aspect-square rounded-[14px] flex items-center justify-center transition-transform duration-200 ${
                      disabled ? '' : 'group-hover:scale-[1.05] group-active:scale-[0.96]'
                    }`}
                    style={{ backgroundColor: flavour.cardColor }}
                  >
                    <img
                      src={flavour.image}
                      alt=""
                      draggable={false}
                      className="h-[78%] w-[78%] object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.22)]"
                      style={{
                        filter: flavour.tint !== 'none' ? flavour.tint : undefined,
                      }}
                    />

                    {count > 1 && (
                      <span className="absolute -top-1.5 -right-1.5 px-1.5 h-[18px] rounded-full bg-white text-[#090A0F] font-mono-cap text-[10px] font-bold flex items-center justify-center shadow">
                        x{count}
                      </span>
                    )}
                  </div>

                  <span className="mt-2 font-mono-cap font-bold text-[9.5px] leading-[1.18] tracking-[0.03em] text-white uppercase text-center min-h-[24px] flex items-center justify-center">
                    <span>
                      {flavour.shortLines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </span>
                  </span>

                  <span
                    className={`mt-1.5 w-[17px] h-[17px] rounded-full flex items-center justify-center transition-all duration-200 ${
                      count > 0
                        ? 'bg-white text-[#090A0F] border border-white'
                        : 'border border-white/45 bg-transparent group-hover:border-white/80'
                    }`}
                  >
                    {count > 0 && <CheckIcon className="w-2.5 h-2.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Pill CTA Button */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isComplete && builderStatus !== 'added'}
            className={`mt-7 h-[44px] px-6 rounded-full inline-flex items-center gap-3 text-[13px] font-bold transition-all duration-300 ${
              builderStatus === 'added'
                ? 'bg-[#9AB8B2] text-[#090A0F] shadow-[0_0_24px_rgba(154,184,178,0.45)] cursor-default'
                : isComplete
                ? 'bg-[#DEDEDE] text-[#090A0F] hover:bg-white hover:scale-[1.03] active:scale-[0.98] cursor-pointer'
                : 'bg-white/35 text-[#111111]/75 cursor-not-allowed'
            }`}
          >
            <span>
              {builderStatus === 'added'
                ? 'Added to cart'
                : isComplete
                ? 'Add to cart'
                : `Pick ${SITE.bundle.size - filledCount} more`}
            </span>
            <span className="font-mono-cap font-normal text-[12px] opacity-75">
              {formatINR(SITE.bundle.price)}
            </span>
          </button>
        </div>

        {/* Right Column: Soft Radial Glow + 3 Triangle Slots */}
        <div className="min-[900px]:col-span-6 relative flex items-center justify-center">
          <div className="relative w-full max-w-[540px] aspect-square flex items-center justify-center">
            {/* Soft Radial Glow */}
            <div
              className="absolute inset-0 rounded-full pointer-events-none transition-[background] duration-600 ease-out"
              style={{
                background: `radial-gradient(circle, ${glowColor} 0%, rgba(154, 184, 178, 0.08) 46%, transparent 72%)`,
              }}
              aria-hidden="true"
            />

            {/* 3 Triangle Slots */}
            {TRIANGLE_SLOTS.map((slot, idx) => {
              const flavourId = builderSlots[idx];
              const flavour = flavourId ? FLAVOURS.find((f) => f.id === flavourId) : null;

              return (
                <div
                  key={idx}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                  style={{
                    left: slot.left,
                    top: slot.top,
                    zIndex: idx === 0 ? 12 : 15 + idx,
                  }}
                >
                  {/* Empty Slot Circle with X */}
                  {!flavour && (
                    <div
                      aria-label={`Empty pack slot ${idx + 1}`}
                      className="w-[28px] h-[28px] rounded-full bg-[#111113] border border-white/75 text-white flex items-center justify-center shadow-lg"
                    >
                      <CloseIcon className="w-3 h-3" />
                    </div>
                  )}

                  {/* Filled Slot Pack + Pinned Remove Button */}
                  <AnimatePresence>
                    {flavour && (
                      <motion.div
                        key={`${idx}-${flavour.id}`}
                        initial={
                          reducedMotion
                            ? { opacity: 0 }
                            : { scale: 0, opacity: 0, rotate: slot.tilt - 10 }
                        }
                        animate={{
                          scale: 1,
                          opacity: 1,
                          rotate: 0,
                        }}
                        exit={reducedMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
                        transition={{
                          type: 'spring',
                          stiffness: 340,
                          damping: 20,
                        }}
                        className="relative"
                      >
                        <div
                          ref={(el) => {
                            floatRefs.current[idx] = el;
                          }}
                          className="relative will-change-transform"
                        >
                          <img
                            ref={(el) => {
                              slotPackRefs.current[idx] = el;
                            }}
                            src={flavour.image}
                            alt={`${flavour.name} selected in slot ${idx + 1}`}
                            draggable={false}
                            className="w-[106px] sm:w-[136px] h-auto object-contain select-none"
                            style={{
                              filter: `${
                                flavour.tint !== 'none' ? flavour.tint + ' ' : ''
                              }drop-shadow(0 20px 30px rgba(0, 0, 0, 0.55))`,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => removeBuilderSlot(idx)}
                            aria-label={`Remove ${flavour.name} from slot ${idx + 1}`}
                            className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-[24px] h-[24px] rounded-full bg-[#141518] border border-white/80 text-white flex items-center justify-center hover:bg-white hover:text-[#090A0F] hover:scale-110 transition-all duration-150 cursor-pointer shadow-md"
                          >
                            <CloseIcon className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
