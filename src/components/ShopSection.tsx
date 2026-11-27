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
    img.style.transform = `perspective(700px) rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg) scale(1.04)`;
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
      className="relative w-full pt-[clamp(68px,8.5vh,104px)] pb-[clamp(24px,4vh,44px)] overflow-hidden select-none"
      style={{ backgroundColor: THEME.cream, zIndex: 20 }}
    >
      {/* Top Heading + Mono Caption */}
      <div className="px-5 min-[900px]:px-[3vw] flex flex-col min-[900px]:flex-row min-[900px]:items-start justify-between gap-4 mb-[clamp(14px,2.6vh,30px)]">
        <h2
          ref={headingRef}
          className="font-display text-[#0B0D0D] uppercase tracking-[-0.03em] leading-[0.92] text-[clamp(48px,6.2vw,120px)]"
        >
          <span className="block overflow-hidden">
            <span className="shop-head-line block will-change-transform">GRAB</span>
          </span>
          <span className="block overflow-hidden">
            <span className="shop-head-line block will-change-transform">A BAG</span>
          </span>
        </h2>

        <p className="font-mono-cap text-[12px] leading-[1.45] text-[#1D1D1D] max-w-[280px] min-[900px]:pt-2">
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
        className="flex items-start gap-[max(12px,1vw)] px-5 min-[900px]:px-[3vw] overflow-x-auto pt-2.5 pb-4 max-[899px]:snap-x max-[899px]:snap-mandatory cursor-grab active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {FLAVOURS.map((flavour, idx) => (
          <article
            key={flavour.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            onPointerMove={(e) => handleCardPointerMove(e, idx)}
            onPointerLeave={() => handleCardPointerLeave(idx)}
            className="group relative shrink-0 overflow-hidden w-[62vw] min-[900px]:w-[max(200px,min(19vw,34vh))] aspect-[0.68] rounded-[24px] max-[899px]:snap-start transition-transform duration-300 ease-out hover:-translate-y-2 will-change-transform"
            style={{ backgroundColor: flavour.cardColor }}
          >
            {/* Top-Centered Flavour Name (6% from top) */}
            <h3 className="absolute top-[6%] inset-x-[8%] text-center font-display text-white uppercase leading-[0.95] tracking-[-0.02em] text-[clamp(14px,1.35vw,24px)]">
              {flavour.shortLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h3>

            {/* Tinted Front Pack Image: centred in lower 75%, ~62% of card height */}
            <div className="absolute inset-x-0 bottom-0 h-[75%] flex items-center justify-center pointer-events-none">
              <img
                ref={(el) => {
                  packImgRefs.current[idx] = el;
                }}
                src={flavour.image}
                alt={`${flavour.name} STRIDE bar`}
                draggable={false}
                className="w-auto max-w-[82%] object-contain transition-transform duration-200 ease-out will-change-transform"
                style={{
                  height: '82.67%',
                  filter: `${
                    flavour.tint !== 'none' ? flavour.tint + ' ' : ''
                  }drop-shadow(0 16px 20px rgba(0, 0, 0, 0.22))`,
                }}
              />
            </div>

            {/* Bottom-Left: Nutrition & ingredients link */}
            <button
              type="button"
              onClick={() => openProductDetails(flavour.id)}
              className="absolute bottom-[14px] left-[14px] z-10 max-w-[90px] font-mono-cap text-[9px] leading-[1.15] underline underline-offset-2 text-[#1C1C1C]/80 hover:text-black transition-colors cursor-pointer text-left"
            >
              Nutrition &amp; ingredients
            </button>

            {/* Bottom-Right: 36px "+" Add Button */}
            <button
              type="button"
              aria-label={`Add ${flavour.name} bar to basket`}
              onClick={(e) => handleAddCard(e, idx, flavour.id)}
              className="absolute bottom-[14px] right-[14px] z-10 overflow-hidden w-[36px] h-[36px] rounded-full bg-[#1C1C1C] text-white flex items-center justify-center shrink-0 shadow-md hover:bg-black hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <PlusIcon className="w-4 h-4" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
