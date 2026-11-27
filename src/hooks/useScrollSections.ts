import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useStore, type SectionId } from '../store/useStore';
import { scrollState } from '../store/scrollState';

gsap.registerPlugin(ScrollTrigger);

export function useScrollSections() {
  const loaderDone = useStore((s) => s.loaderDone);
  const lenisRef = useRef<Lenis | null>(null);
  const insideTriggerRef = useRef<ScrollTrigger | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lenis = new Lenis({
      lerp: prefersReduced ? 1 : 0.09,
      smoothWheel: !prefersReduced,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // 1. Hero -> Inside transition (0..1 as Hero scrolls off screen)
      ScrollTrigger.create({
        trigger: '#flavors-section',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        onUpdate: (self) => {
          scrollState.heroToInside = self.progress;
          if (self.progress < 0.99) {
            scrollState.insideExit = 0;
            scrollState.canvasOpacity = 1;
          }
          if (self.progress < 0.55) {
            useStore.getState().setActiveSection('flavors');
          } else if (scrollState.insideExit < 0.4) {
            useStore.getState().setActiveSection('inside');
          }
        },
      });

      // 2. Inside Section pinned 400vh scroll scrub (pin 300% + 100% height = 400vh)
      insideTriggerRef.current = ScrollTrigger.create({
        trigger: '#inside-section',
        start: 'top top',
        end: '+=300%',
        pin: true,
        scrub: 0.8,
        onUpdate: (self) => {
          scrollState.insideProgress = self.progress;
          if (self.isActive) {
            scrollState.insideExit = 0;
            scrollState.canvasOpacity = 1;
          }
          const step = Math.min(3, Math.floor(self.progress * 4));
          const store = useStore.getState();
          if (store.insideStep !== step) {
            store.setInsideStep(step);
          }
          if (self.isActive) {
            store.setActiveSection('inside');
          }
        },
      });

      // 3. Inside -> Shop transition (cream rising up, 3D pack exiting)
      ScrollTrigger.create({
        trigger: '#shop-section',
        start: 'top bottom',
        end: 'top top',
        scrub: 0.5,
        onUpdate: (self) => {
          scrollState.insideExit = self.progress;
          scrollState.canvasOpacity = Math.max(0, 1 - self.progress * 1.65);
          if (self.progress > 0.45) {
            const rangeEl = document.getElementById('range-section');
            const rangeTop = rangeEl?.getBoundingClientRect().top ?? 9999;
            if (rangeTop > window.innerHeight * 0.45) {
              useStore.getState().setActiveSection('shop');
            }
          } else if (scrollState.heroToInside > 0.55) {
            useStore.getState().setActiveSection('inside');
          }
        },
      });

      // 4. Shop -> Range transition (near-black background, dark nav & mint CTA)
      ScrollTrigger.create({
        trigger: '#range-section',
        start: 'top 52%',
        end: 'bottom bottom',
        onEnter: () => {
          scrollState.canvasOpacity = 0;
          useStore.getState().setActiveSection('range');
        },
        onLeaveBack: () => {
          scrollState.canvasOpacity = 0;
          useStore.getState().setActiveSection('shop');
        },
      });
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
      insideTriggerRef.current = null;
    };
  }, []);

  // Refresh ScrollTrigger once assets and fonts finish loading
  useEffect(() => {
    if (!loaderDone) return;
    const id = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 80);
    return () => clearTimeout(id);
  }, [loaderDone]);

  const scrollToSection = useCallback((id: SectionId) => {
    const lenis = lenisRef.current;
    const map: Record<SectionId, string> = {
      flavors: '#flavors-section',
      inside: '#inside-section',
      shop: '#shop-section',
      range: '#range-section',
    };
    const target = document.querySelector<HTMLElement>(map[id]);
    if (!target) return;

    if (lenis) {
      lenis.scrollTo(target, { duration: 1.1 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const scrollToInsideStep = useCallback((stepIdx: number) => {
    const st = insideTriggerRef.current;
    const lenis = lenisRef.current;
    if (!st || !lenis) return;
    const targetProgress = Math.min(0.95, stepIdx * 0.25 + 0.08);
    const targetY = st.start + (st.end - st.start) * targetProgress;
    lenis.scrollTo(targetY, { duration: 0.9 });
  }, []);

  return { scrollToSection, scrollToInsideStep };
}
