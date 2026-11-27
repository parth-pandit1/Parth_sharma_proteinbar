import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBasketCount, useStore, type SectionId } from '../store/useStore';
import { BackArrowIcon, BasketIcon } from './Icons';

const NAV_ITEMS: { id: SectionId; label: string }[] = [
  { id: 'flavors', label: 'Flavors' },
  { id: 'inside', label: 'Inside' },
  { id: 'shop', label: 'Shop' },
  { id: 'range', label: 'Range' },
];

export function Nav({ onScrollToSection }: { onScrollToSection?: (id: SectionId) => void }) {
  const activeSection = useStore((s) => s.activeSection);
  const loaderDone = useStore((s) => s.loaderDone);
  const basket = useStore((s) => s.basket);
  const basketBounceId = useStore((s) => s.basketBounceId);
  const setBasketOpen = useStore((s) => s.setBasketOpen);
  const setPromoOpen = useStore((s) => s.setPromoOpen);
  const setWaitlistOpen = useStore((s) => s.setWaitlistOpen);

  const basketBtnRef = useRef<HTMLButtonElement>(null);
  const count = getBasketCount(basket);
  const isDark = activeSection === 'range';

  useEffect(() => {
    if (basketBounceId === 0 || !basketBtnRef.current) return;
    const el = basketBtnRef.current;
    el.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.26)' },
        { transform: 'scale(0.95)' },
        { transform: 'scale(1)' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }, [basketBounceId]);

  const handleNavClick = (id: SectionId) => {
    if (onScrollToSection) {
      onScrollToSection(id);
    } else {
      useStore.getState().setActiveSection(id);
    }
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={loaderDone ? { opacity: 1, y: 0 } : { opacity: 0, y: -14 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
      className="fixed top-0 left-0 right-0 z-50 pointer-events-none px-4 sm:px-7 pt-4 sm:pt-5 flex items-center justify-between"
    >
      {/* Top-Left: Back circle + STRIDE wordmark */}
      <div className="pointer-events-auto flex items-center gap-2.5 min-[900px]:gap-3">
        <button
          type="button"
          onClick={() => handleNavClick('flavors')}
          aria-label="Back to top flavours"
          className={`w-8 h-8 min-[900px]:w-9 min-[900px]:h-9 rounded-full flex items-center justify-center transition-all duration-400 cursor-pointer hover:scale-105 active:scale-95 ${
            isDark
              ? 'bg-[#262628] text-white border border-white/15'
              : 'bg-[#242424] text-white shadow-sm'
          }`}
        >
          <BackArrowIcon className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('flavors')}
          className="hidden min-[900px]:inline-block font-display-800 text-[14px] tracking-[0.04em] uppercase transition-colors duration-400 cursor-pointer select-none"
          style={{ color: isDark ? '#FFFFFF' : '#111111' }}
        >
          STRIDE
        </button>
      </div>

      {/* Top-Centre: Pill Navigation */}
      <nav
        aria-label="Primary sections"
        className="pointer-events-auto flex items-center rounded-full p-[3px] backdrop-blur-md transition-all duration-400"
        style={{
          border: isDark
            ? '1px solid rgba(255, 255, 255, 0.28)'
            : activeSection === 'shop'
            ? '1px solid rgba(17, 17, 17, 0.14)'
            : '1px solid rgba(255, 255, 255, 0.55)',
          backgroundColor: isDark
            ? 'rgba(18, 20, 24, 0.65)'
            : activeSection === 'shop'
            ? 'rgba(255, 255, 255, 0.68)'
            : 'rgba(255, 255, 255, 0.18)',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className="relative px-2.5 min-[900px]:px-[16px] py-[5px] rounded-full text-[11px] min-[900px]:text-[13px] font-medium leading-none transition-colors duration-300 cursor-pointer select-none"
              style={{
                color: active ? '#111111' : isDark ? '#F5F5F5' : '#111111',
              }}
            >
              {active && (
                <motion.span
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Top-Right: % OFF + Basket + First dibs */}
      <div className="pointer-events-auto flex items-center gap-1.5 min-[900px]:gap-2.5">
        <button
          type="button"
          onClick={() => setPromoOpen(true)}
          aria-label="View bundle discount offer"
          className="hidden min-[900px]:inline-flex items-center justify-center h-[34px] px-3.5 rounded-full text-[11px] font-bold tracking-[0.04em] transition-all duration-400 cursor-pointer hover:scale-[1.03]"
          style={{
            border: isDark
              ? '1px solid rgba(255, 255, 255, 0.32)'
              : activeSection === 'shop'
              ? '1px solid rgba(17, 17, 17, 0.18)'
              : '1px solid rgba(255, 255, 255, 0.55)',
            color: isDark ? '#FFFFFF' : '#111111',
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)',
          }}
        >
          % OFF
        </button>

        <button
          id="nav-basket-btn"
          ref={basketBtnRef}
          type="button"
          onClick={() => setBasketOpen(true)}
          aria-label={`Open basket${count > 0 ? `, ${count} items` : ''}`}
          className="relative w-[34px] h-[34px] rounded-full flex items-center justify-center transition-all duration-400 cursor-pointer hover:scale-105"
          style={{
            border: isDark
              ? '1px solid rgba(255, 255, 255, 0.32)'
              : activeSection === 'shop'
              ? '1px solid rgba(17, 17, 17, 0.18)'
              : '1px solid rgba(255, 255, 255, 0.55)',
            color: isDark ? '#FFFFFF' : '#111111',
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)',
          }}
        >
          <BasketIcon className="w-4 h-4" />
          <AnimatePresence>
            {count > 0 && (
              <motion.span
                key={count}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#111111] text-[10px] font-bold flex items-center justify-center shadow-sm"
              >
                {count}
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <button
          type="button"
          onClick={() => setWaitlistOpen(true)}
          className="h-[34px] px-4 rounded-full text-[12px] font-semibold tracking-[0.01em] transition-all duration-400 cursor-pointer hover:scale-[1.03] active:scale-[0.98]"
          style={{
            backgroundColor: isDark ? '#9AB8B2' : '#0B0D0D',
            color: isDark ? '#0B0D0D' : '#FFFFFF',
          }}
        >
          First dibs
        </button>
      </div>
    </motion.header>
  );
}
