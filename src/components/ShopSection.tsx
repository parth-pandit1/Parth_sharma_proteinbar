import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FLAVOURS, THEME } from '../data/flavours';
import { scheduleDrawerOpen, useStore } from '../store/useStore';
import { flyPackToBasket } from '../utils/flyToBasket';
import { PlusIcon } from './Icons';

gsap.registerPlugin(ScrollTrigger);

export function ShopSection() {
  const addSingleToBasket = useStore((s) => s.addSingleToBasket);
  const openProductDetails = useStore((s) => s.openProductDetails);

  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const packImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const dragStateRef = useRef({ active: false, startX: 0, scrollLeft: 0 });

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Entrance animations on scroll
  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      if (headingRef.current) {
        const lines = headingRef.current.querySelectorAll('.shop-head-line');
        gsap.fromTo(
          lines,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 78%',
              once: true,
            },
          }
        );
      }

      const cards = cardRefs.current.filter(Boolean);
      if (cards.length) {
        gsap.fromTo(
          cards,
          { y: 60, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: rowRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>, idx: number) => {
    if (reducedMotion) return;
    const img = packImgRefs.current[idx];
    if (!img) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    img.style.transform = `perspective(700px) rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg) scale(1.045)`;
  };

  const handleCardPointerLeave = (idx: number) => {
    const img = packImgRefs.current[idx];
    if (!img) return;
    img.style.transform = 'perspective(700px) rotateY(0deg) rotateX(0deg) scale(1)';
  };

  const handleAddCard = (e: React.MouseEvent<HTMLButtonElement>, idx: number, flavourId: string) => {
    e.stopPropagation();
    const flavour = FLAVOURS[idx];
    const btn = e.currentTarget;

    // Button click ripple
    const ripple = document.createElement('span');
    ripple.className =
      'absolute inset-0 rounded-full bg-white/45 pointer-events-none animate-ping';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 450);

    const imgEl = packImgRefs.current[idx];
    addSingleToBasket(flavourId);
    flyPackToBasket(imgEl, flavour.image, flavour.tint, { duration: 0.7 });
    scheduleDrawerOpen(720);
  };

  // Drag-to-scroll on horizontal row
  const onRowMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const row = rowRef.current;
    if (!row) return;
    dragStateRef.current = {
      active: true,
      startX: e.pageX - row.offsetLeft,
      scrollLeft: row.scrollLeft,
    };
  };

  const onRowMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const row = rowRef.current;
    if (!row || !dragStateRef.current.active) return;
    const x = e.pageX - row.offsetLeft;
    const walk = (x - dragStateRef.current.startX) * 1.25;
    row.scrollLeft = dragStateRef.current.scrollLeft - walk;
  };

  const stopDrag = () => {
    dragStateRef.current.active = false;
  };

  return (
    <section
      id="shop-section"
      ref={sectionRef}
      className="relative w-full py-20 sm:py-24 overflow-hidden select-none"
      style={{ backgroundColor: THEME.cream, zIndex: 20 }}
    >
      {/* Top Heading + Mono Caption */}
      <div className="px-5 sm:px-9 lg:px-10 flex flex-col min-[900px]:flex-row min-[900px]:items-start justify-between gap-5 mb-7 sm:mb-9">
        <h2
          ref={headingRef}
          className="font-display text-[#0B0D0D] uppercase tracking-[-0.03em] leading-[0.92] text-[clamp(40px,5.6vw,84px)]"
        >
          <span className="block overflow-hidden">
            <span className="shop-head-line block will-change-transform">GRAB</span>
          </span>
          <span className="block overflow-hidden">
            <span className="shop-head-line block will-change-transform">A BAG</span>
          </span>
        </h2>

        <p className="font-mono-cap text-[12px] leading-[1.45] text-[#1D1D1D] max-w-[280px] md:pt-2">
          Five bold flavours. Same real ingredients. Pick your favourite (or try them all).
        </p>
      </div>

      {/* 5-Card Horizontal Scroll/Drag Row */}
      <div
        ref={rowRef}
        onMouseDown={onRowMouseDown}
        onMouseMove={onRowMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        className="flex gap-3.5 sm:gap-4 px-5 sm:px-9 lg:px-10 overflow-x-auto pb-4 cursor-grab active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {FLAVOURS.map((flavour, idx) => (
          <article
            key={flavour.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            onPointerMove={(e) => handleCardPointerMove(e, idx)}
            onPointerLeave={() => handleCardPointerLeave(idx)}
            className="group relative shrink-0 w-[68vw] sm:w-[40vw] min-[900px]:w-[19.3vw] min-w-[215px] aspect-[0.635] rounded-[24px] sm:rounded-[28px] p-5 sm:p-6 flex flex-col items-center justify-between transition-transform duration-300 ease-out hover:-translate-y-2 will-change-transform"
            style={{ backgroundColor: flavour.cardColor }}
          >
            {/* Top-Centered Flavour Name (matching video f_204.png) */}
            <h3 className="font-display text-white uppercase text-center leading-[0.96] tracking-[-0.02em] text-[clamp(18px,1.75vw,25px)] mt-1">
              {flavour.shortLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h3>

            {/* Tinted Front Pack Image */}
            <div className="relative flex-1 w-full flex items-center justify-center my-2 pointer-events-none">
              <img
                ref={(el) => {
                  packImgRefs.current[idx] = el;
                }}
                src={flavour.image}
                alt={`${flavour.name} STRIDE bar`}
                draggable={false}
                className="w-[78%] max-h-[94%] object-contain transition-transform duration-200 ease-out will-change-transform"
                style={{
                  filter: `${
                    flavour.tint !== 'none' ? flavour.tint + ' ' : ''
                  }drop-shadow(0 18px 22px rgba(0, 0, 0, 0.22))`,
                }}
              />
            </div>

            {/* Bottom Bar: Nutrition & ingredients link + Add button */}
            <div className="w-full flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openProductDetails(flavour.id)}
                className="font-mono-cap text-[10px] underline underline-offset-4 text-[#1C1C1C]/80 hover:text-black transition-colors cursor-pointer text-left"
              >
                Nutrition &amp; ingredients
              </button>
              <button
                type="button"
                aria-label={`Add ${flavour.name} bar to basket`}
                onClick={(e) => handleAddCard(e, idx, flavour.id)}
                className="relative overflow-hidden w-[36px] h-[36px] rounded-full bg-[#1C1C1C] text-white flex items-center justify-center shrink-0 shadow-md hover:bg-black hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
