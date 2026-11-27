import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE, formatINR } from '../config/site';
import { FLAVOURS } from '../data/flavours';
import { useStore } from '../store/useStore';
import { CloseIcon } from './Icons';

export function Basket() {
  const basket = useStore((s) => s.basket);
  const basketOpen = useStore((s) => s.basketOpen);
  const promoOpen = useStore((s) => s.promoOpen);
  const waitlistOpen = useStore((s) => s.waitlistOpen);
  const setBasketOpen = useStore((s) => s.setBasketOpen);
  const setPromoOpen = useStore((s) => s.setPromoOpen);
  const setWaitlistOpen = useStore((s) => s.setWaitlistOpen);
  const removeBasketItem = useStore((s) => s.removeBasketItem);
  const clearBasket = useStore((s) => s.clearBasket);
  const openProductDetails = useStore((s) => s.openProductDetails);

  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  const subtotal = basket.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const regularBundleTotal = SITE.product.mrpPerBag * SITE.bundle.size;

  return (
    <>
      {/* Basket Slide-Over Drawer */}
      <AnimatePresence>
        {basketOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-xs flex justify-end"
            onClick={() => setBasketOpen(false)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-[#090A0F] text-white border-l border-white/10 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-white/10">
                  <h2 className="font-display text-xl tracking-wide">YOUR BASKET</h2>
                  <button
                    type="button"
                    aria-label="Close basket"
                    onClick={() => setBasketOpen(false)}
                    className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>

                {basket.length === 0 ? (
                  <div className="py-16 text-center text-white/55 font-mono-cap text-xs uppercase tracking-wider">
                    Your basket is empty. Grab a bar or build a 3-pack!
                  </div>
                ) : (
                  <ul className="divide-y divide-white/10 mt-2 max-h-[60vh] overflow-y-auto">
                    {basket.map((item) => {
                      const primaryFlavour = FLAVOURS.find((f) => f.id === item.flavourIds[0]);
                      return (
                        <li key={item.id} className="py-4 flex items-center gap-3.5">
                          <div
                            className="w-12 h-14 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: primaryFlavour?.cardColor ?? '#DFB66E' }}
                          >
                            <img
                              src={primaryFlavour?.image}
                              alt={item.title}
                              className="h-11 object-contain"
                              style={{
                                filter:
                                  primaryFlavour?.tint && primaryFlavour.tint !== 'none'
                                    ? primaryFlavour.tint
                                    : undefined,
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{item.title}</p>
                            <p className="font-mono-cap text-[10px] text-white/60 uppercase truncate">
                              {item.subtitle}
                            </p>
                            <p className="font-mono-cap text-xs text-[#9AB8B2] mt-1">
                              Qty {item.quantity} · {formatINR(item.price * item.quantity)}
                            </p>
                            {primaryFlavour && (
                              <button
                                type="button"
                                onClick={() => openProductDetails(primaryFlavour.id)}
                                className="mt-1 font-mono-cap text-[10px] underline underline-offset-2 text-white/65 hover:text-white cursor-pointer"
                              >
                                Nutrition &amp; ingredients
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => removeBasketItem(item.id)}
                            className="text-white/45 hover:text-white text-xs font-mono-cap px-2 py-1 cursor-pointer"
                          >
                            Remove
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {basket.length > 0 && (
                <div className="pt-5 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between font-mono-cap text-sm">
                    <span className="text-white/65">SUBTOTAL</span>
                    <span className="text-white font-bold">{formatINR(subtotal)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearBasket();
                      setBasketOpen(false);
                    }}
                    className="w-full h-11 rounded-full bg-[#9AB8B2] text-[#090A0F] font-bold text-sm hover:brightness-105 transition cursor-pointer"
                  >
                    Checkout · {formatINR(subtotal)}
                  </button>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* % OFF Promo Modal */}
      <AnimatePresence>
        {promoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPromoOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[#090A0F] text-white border border-white/15 p-6 relative"
            >
              <button
                type="button"
                aria-label="Close offer"
                onClick={() => setPromoOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full border border-white/15 flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
              <p className="font-mono-cap text-[11px] uppercase tracking-widest text-[#9AB8B2]">
                BUNDLE OFFER
              </p>
              <h3 className="font-display text-2xl mt-2">
                SAVE {formatINR(SITE.bundle.saving)} ON ANY {SITE.bundle.size} PACK
              </h3>
              <p className="font-mono-cap text-xs text-white/70 mt-3 leading-relaxed">
                Mix and match any three {SITE.brandName} plant protein bars for{' '}
                {formatINR(SITE.bundle.price)} instead of {formatINR(regularBundleTotal)}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPromoOpen(false);
                  document.getElementById('range-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="mt-5 w-full h-10 rounded-full bg-white text-[#090A0F] font-bold text-xs uppercase tracking-wide hover:scale-[1.02] transition cursor-pointer"
              >
                Build your 3 pack
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First dibs Modal */}
      <AnimatePresence>
        {waitlistOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setWaitlistOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[#090A0F] text-white border border-white/15 p-6 relative"
            >
              <button
                type="button"
                aria-label="Close first dibs"
                onClick={() => setWaitlistOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full border border-white/15 flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
              <p className="font-mono-cap text-[11px] uppercase tracking-widest text-[#DFB66E]">
                LIMITED DROPS
              </p>
              <h3 className="font-display text-2xl mt-2">GET FIRST DIBS</h3>
              {joined ? (
                <p className="font-mono-cap text-xs text-[#9AB8B2] mt-4">
                  You&apos;re on the list! Watch your inbox for early access to new flavours.
                </p>
              ) : (
                <form
                  className="mt-4 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (email.trim()) setJoined(true);
                  }}
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full h-10 px-4 rounded-full bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#9AB8B2]"
                  />
                  <button
                    type="submit"
                    className="w-full h-10 rounded-full bg-[#9AB8B2] text-[#090A0F] font-bold text-xs uppercase tracking-wide hover:brightness-105 transition cursor-pointer"
                  >
                    Join waitlist
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
