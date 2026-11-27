import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { preloadPackAssets } from '../utils/textureCache';
import { useStore } from '../store/useStore';

export function Loader() {
  const loaderDone = useStore((s) => s.loaderDone);
  const loadProgress = useStore((s) => s.loadProgress);
  const setLoadProgress = useStore((s) => s.setLoadProgress);
  const setLoaderDone = useStore((s) => s.setLoaderDone);

  useEffect(() => {
    let active = true;
    const minWait = new Promise((r) => setTimeout(r, 420));

    Promise.all([
      preloadPackAssets((pct) => {
        if (active) setLoadProgress(pct);
      }),
      minWait,
    ]).then(() => {
      if (!active) return;
      setLoadProgress(100);
      setTimeout(() => {
        if (active) setLoaderDone(true);
      }, 180);
    });

    return () => {
      active = false;
    };
  }, [setLoadProgress, setLoaderDone]);

  return (
    <AnimatePresence>
      {!loaderDone && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] bg-[#090A0F] text-white flex flex-col items-center justify-center gap-5"
        >
          <div className="font-display text-3xl sm:text-4xl tracking-[0.08em]">STRIDE</div>
          <div className="w-44 h-[2px] bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#DFB66E] transition-all duration-200 ease-out"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
          <div className="font-mono-cap text-[11px] uppercase tracking-[0.18em] text-white/55">
            LOADING PACKS · {loadProgress}%
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
