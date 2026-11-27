import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { z } from 'zod';
import { SITE, formatINR } from '../config/site';
import { FLAVOURS } from '../data/flavours';
import {
  MAX_LINE_QTY,
  MIN_LINE_QTY,
  calcTotals,
  getLineTotal,
  type CartLine,
} from '../lib/pricing';
import { safeStorageGet, safeStorageRemove, safeStorageSet } from '../lib/storage';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  generateOrderId,
  getFlavourDisplayName,
  openWhatsAppUrl,
  type CustomerDetails,
} from '../lib/whatsapp';
import { useStore } from '../store/useStore';
import {
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  WhatsAppIcon,
} from './Icons';

const CUSTOMER_STORAGE_KEY = 'stride-customer-v1';

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name'),
  address: z.string().trim().min(5, 'Please enter your full delivery address'),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit Indian pincode'),
  notes: z.string().trim().max(240, 'Notes must be 240 characters or less').optional(),
});

function loadSavedCustomer(): CustomerDetails {
  const raw = safeStorageGet(CUSTOMER_STORAGE_KEY);
  if (!raw) return { fullName: '', address: '', pincode: '', notes: '' };
  try {
    const parsed = JSON.parse(raw) as Partial<CustomerDetails>;
    return {
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
      address: typeof parsed.address === 'string' ? parsed.address : '',
      pincode: typeof parsed.pincode === 'string' ? parsed.pincode : '',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
    };
  } catch {
    return { fullName: '', address: '', pincode: '', notes: '' };
  }
}

interface OrderConfirmation {
  orderId: string;
  message: string;
  url: string;
}

export function Basket() {
  const basket = useStore((s) => s.basket);
  const basketOpen = useStore((s) => s.basketOpen);
  const promoOpen = useStore((s) => s.promoOpen);
  const waitlistOpen = useStore((s) => s.waitlistOpen);
  const productDetailsOpen = useStore((s) => s.productDetailsFlavourId !== null);

  const setBasketOpen = useStore((s) => s.setBasketOpen);
  const setPromoOpen = useStore((s) => s.setPromoOpen);
  const setWaitlistOpen = useStore((s) => s.setWaitlistOpen);
  const incrementLineQty = useStore((s) => s.incrementLineQty);
  const decrementLineQty = useStore((s) => s.decrementLineQty);
  const removeBasketItem = useStore((s) => s.removeBasketItem);
  const clearBasket = useStore((s) => s.clearBasket);
  const openProductDetails = useStore((s) => s.openProductDetails);

  const [customer, setCustomer] = useState<CustomerDetails>(() => loadSavedCustomer());
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CustomerDetails, string>>>({});
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [copied, setCopied] = useState(false);

  const drawerRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLTextAreaElement>(null);
  const pincodeInputRef = useRef<HTMLInputElement>(null);

  const totals = calcTotals(basket);
  const regularBundleTotal = SITE.product.mrpPerBag * SITE.bundle.size;
  const earlyAccessUrl = buildWhatsAppUrl(
    `Hi ${SITE.brandName}! Please add me to the early-access list. My name: `
  );

  // Persist customer details whenever updated
  useEffect(() => {
    const hasAny =
      customer.fullName.trim() ||
      customer.address.trim() ||
      customer.pincode.trim() ||
      (customer.notes ?? '').trim();
    if (hasAny) {
      safeStorageSet(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
    }
  }, [customer]);

  // Body scroll lock, Esc close, focus trap, and focus restoration
  useEffect(() => {
    if (!basketOpen) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (useStore.getState().productDetailsFlavourId !== null) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setBasketOpen(false);
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      if (!productDetailsOpen) {
        document.body.style.overflow = prevOverflow;
      }
      lastFocusedRef.current?.focus?.();
    };
  }, [basketOpen, productDetailsOpen, setBasketOpen]);

  // Esc closes promo / waitlist modals
  useEffect(() => {
    if (!promoOpen && !waitlistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPromoOpen(false);
        setWaitlistOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [promoOpen, waitlistOpen, setPromoOpen, setWaitlistOpen]);

  const handleFieldChange = (field: keyof CustomerDetails, value: string) => {
    setCustomer((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleClearSavedDetails = () => {
    safeStorageRemove(CUSTOMER_STORAGE_KEY);
    setCustomer({ fullName: '', address: '', pincode: '', notes: '' });
    setFieldErrors({});
  };

  const handleOrderOnWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (basket.length === 0) return;

    const result = checkoutSchema.safeParse(customer);
    if (!result.success) {
      const nextErrors: Partial<Record<keyof CustomerDetails, string>> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof CustomerDetails | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);

      if (nextErrors.fullName) nameInputRef.current?.focus();
      else if (nextErrors.address) addressInputRef.current?.focus();
      else if (nextErrors.pincode) pincodeInputRef.current?.focus();
      return;
    }

    const orderId = generateOrderId();
    const message = buildWhatsAppOrderMessage(basket, result.data, orderId);
    const url = buildWhatsAppUrl(message);

    setCopied(false);
    setConfirmation({ orderId, message, url });
    openWhatsAppUrl(url);
  };

  const handleCopyMessage = async () => {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions restricted
    }
  };

  const handleStartNewOrder = () => {
    clearBasket();
    setConfirmation(null);
    setCopied(false);
    setBasketOpen(false);
  };

  const handleShopNow = () => {
    setBasketOpen(false);
    document.getElementById('shop-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderLineThumbnail = (line: CartLine) => {
    if (line.kind === 'bundle') {
      return (
        <div className="relative w-14 h-16 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
          {line.flavourIds.map((fId, idx) => {
            const fl = FLAVOURS.find((f) => f.id === fId);
            const offsets = [-11, 0, 11];
            const rots = [-9, 0, 9];
            return (
              <img
                key={`${fId}-${idx}`}
                src={fl?.image}
                alt=""
                className="absolute h-11 object-contain"
                style={{
                  transform: `translateX(${offsets[idx]}px) rotate(${rots[idx]}deg)`,
                  zIndex: idx === 1 ? 3 : 1,
                  filter: fl?.tint && fl.tint !== 'none' ? fl.tint : undefined,
                }}
              />
            );
          })}
        </div>
      );
    }

    const fl = FLAVOURS.find((f) => f.id === line.flavourId);
    return (
      <div
        className="w-14 h-16 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: fl?.cardColor ?? '#DFB66E' }}
      >
        <img
          src={fl?.image}
          alt={fl?.name ?? line.flavourId}
          className="h-12 object-contain"
          style={{
            filter: fl?.tint && fl.tint !== 'none' ? fl.tint : undefined,
          }}
        />
      </div>
    );
  };

  const hasSavedInfo = Boolean(
    customer.fullName.trim() ||
      customer.address.trim() ||
      customer.pincode.trim() ||
      (customer.notes ?? '').trim()
  );

  return (
    <>
      {/* Cart Slide-Over Drawer */}
      <AnimatePresence>
        {basketOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex justify-end"
            onClick={() => setBasketOpen(false)}
          >
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Shopping cart"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-[#090A0F] text-white border-l border-white/10 flex flex-col"
            >
              {/* Header */}
              <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="font-display text-xl tracking-wide">YOUR BASKET</h2>
                  <p className="font-mono-cap text-[10px] uppercase tracking-wider text-white/55 mt-0.5">
                    {totals.totalBars} {totals.totalBars === 1 ? 'bar' : 'bars'} selected
                  </p>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  aria-label="Close basket"
                  onClick={() => setBasketOpen(false)}
                  className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Confirmation Screen after opening WhatsApp */}
              {confirmation ? (
                <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="w-12 h-12 rounded-full bg-[#25D366]/20 border border-[#25D366]/50 text-[#25D366] flex items-center justify-center">
                      <CheckIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-mono-cap text-[11px] uppercase tracking-widest text-[#9AB8B2]">
                        ORDER {confirmation.orderId}
                      </p>
                      <h3 className="font-display text-2xl mt-1 leading-tight">
                        PRESS SEND IN WHATSAPP TO PLACE YOUR ORDER
                      </h3>
                      <p className="font-mono-cap text-xs text-white/70 mt-2 leading-relaxed">
                        Payment via UPI or Cash on Delivery and delivery charges are confirmed
                        directly on WhatsApp chat.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                      <p className="font-mono-cap text-[10px] uppercase tracking-wider text-white/50 mb-2">
                        ORDER MESSAGE PREVIEW
                      </p>
                      <pre className="font-mono-cap text-[11px] text-white/85 whitespace-pre-wrap break-words leading-relaxed">
                        {confirmation.message}
                      </pre>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-white/10">
                    <a
                      href={confirmation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-11 rounded-full bg-[#25D366] text-[#06180B] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Didn&apos;t open? Tap here</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="w-full h-10 rounded-full border border-white/25 text-white font-semibold text-xs hover:bg-white/10 transition cursor-pointer"
                    >
                      {copied ? 'Copied order message!' : 'Copy order message'}
                    </button>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setConfirmation(null)}
                        className="font-mono-cap text-[11px] text-white/60 hover:text-white underline underline-offset-4 cursor-pointer"
                      >
                        Back to cart
                      </button>
                      <button
                        type="button"
                        onClick={handleStartNewOrder}
                        className="font-mono-cap text-[11px] text-[#9AB8B2] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Start a new order
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Scrollable Body: Items + Form */}
                  <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
                    {basket.length === 0 ? (
                      <div className="py-14 text-center space-y-4">
                        <p className="font-mono-cap text-xs uppercase tracking-wider text-white/60">
                          Your basket is empty. Grab a bar or build a 3-pack!
                        </p>
                        <button
                          type="button"
                          onClick={handleShopNow}
                          className="h-10 px-6 rounded-full bg-white text-[#090A0F] font-bold text-xs uppercase tracking-wide hover:scale-[1.03] transition cursor-pointer"
                        >
                          Shop now
                        </button>
                      </div>
                    ) : (
                      <>
                        <ul className="divide-y divide-white/10">
                          {basket.map((line) => {
                            const lineTitle =
                              line.kind === 'bundle'
                                ? `${SITE.bundle.size}-Pack: ${line.flavourIds
                                    .map(getFlavourDisplayName)
                                    .join(', ')}`
                                : getFlavourDisplayName(line.flavourId);
                            const primaryFlavourId =
                              line.kind === 'bundle' ? line.flavourIds[0] : line.flavourId;

                            return (
                              <li key={line.id} className="py-4 flex items-start gap-3.5">
                                {renderLineThumbnail(line)}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-bold text-sm leading-snug">
                                      {lineTitle}
                                    </p>
                                    <span className="font-mono-cap text-sm font-bold text-white shrink-0">
                                      {formatINR(getLineTotal(line))}
                                    </span>
                                  </div>

                                  <p className="font-mono-cap text-[10px] text-white/60 uppercase mt-0.5">
                                    {line.kind === 'bundle'
                                      ? `Saves ${formatINR(SITE.bundle.saving * line.qty)} · ${formatINR(SITE.bundle.price)} each`
                                      : `Single Bar · ${SITE.product.netWeight} · ${formatINR(SITE.product.mrpPerBag)} each`}
                                  </p>

                                  <div className="mt-2.5 flex items-center justify-between gap-2">
                                    <div className="inline-flex items-center rounded-full border border-white/20 bg-white/5">
                                      <button
                                        type="button"
                                        aria-label={`Decrease quantity of ${lineTitle}`}
                                        disabled={line.qty <= MIN_LINE_QTY}
                                        onClick={() => decrementLineQty(line.id)}
                                        className="w-7 h-7 flex items-center justify-center text-white disabled:opacity-30 hover:bg-white/10 rounded-l-full cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        <MinusIcon className="w-3 h-3" />
                                      </button>
                                      <span
                                        aria-label={`Quantity ${line.qty}`}
                                        className="px-2.5 font-mono-cap text-xs font-bold"
                                      >
                                        {line.qty}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label={`Increase quantity of ${lineTitle}`}
                                        disabled={line.qty >= MAX_LINE_QTY}
                                        onClick={() => incrementLineQty(line.id)}
                                        className="w-7 h-7 flex items-center justify-center text-white disabled:opacity-30 hover:bg-white/10 rounded-r-full cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        <PlusIcon className="w-3 h-3" />
                                      </button>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      <button
                                        type="button"
                                        onClick={() => openProductDetails(primaryFlavourId)}
                                        className="font-mono-cap text-[10px] underline underline-offset-2 text-white/65 hover:text-white cursor-pointer"
                                      >
                                        Nutrition &amp; ingredients
                                      </button>
                                      <button
                                        type="button"
                                        aria-label={`Remove ${lineTitle}`}
                                        onClick={() => removeBasketItem(line.id)}
                                        className="text-white/45 hover:text-red-300 text-[11px] font-mono-cap cursor-pointer"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>

                        {/* Delivery Details Form */}
                        <form
                          id="whatsapp-checkout-form"
                          onSubmit={handleOrderOnWhatsApp}
                          noValidate
                          className="pt-4 border-t border-white/10 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-mono-cap text-[11px] uppercase tracking-wider text-white/75">
                              Delivery Details
                            </h3>
                            {hasSavedInfo && (
                              <button
                                type="button"
                                onClick={handleClearSavedDetails}
                                className="font-mono-cap text-[10px] text-white/50 hover:text-white underline underline-offset-2 cursor-pointer"
                              >
                                Clear saved details
                              </button>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-name"
                              className="block font-mono-cap text-[10px] uppercase tracking-wider text-white/65 mb-1"
                            >
                              Full name *
                            </label>
                            <input
                              id="checkout-name"
                              ref={nameInputRef}
                              type="text"
                              required
                              autoComplete="name"
                              value={customer.fullName}
                              onChange={(e) => handleFieldChange('fullName', e.target.value)}
                              placeholder="Aarav Mehta"
                              className="w-full h-10 px-3.5 rounded-xl bg-white/8 border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#9AB8B2]"
                            />
                            {fieldErrors.fullName && (
                              <p className="mt-1 font-mono-cap text-[10px] text-red-300">
                                {fieldErrors.fullName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="checkout-address"
                              className="block font-mono-cap text-[10px] uppercase tracking-wider text-white/65 mb-1"
                            >
                              Delivery address *
                            </label>
                            <textarea
                              id="checkout-address"
                              ref={addressInputRef}
                              required
                              rows={2}
                              autoComplete="street-address"
                              value={customer.address}
                              onChange={(e) => handleFieldChange('address', e.target.value)}
                              placeholder="House / Flat, Street, Area, City"
                              className="w-full px-3.5 py-2 rounded-xl bg-white/8 border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#9AB8B2] resize-none"
                            />
                            {fieldErrors.address && (
                              <p className="mt-1 font-mono-cap text-[10px] text-red-300">
                                {fieldErrors.address}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label
                                htmlFor="checkout-pincode"
                                className="block font-mono-cap text-[10px] uppercase tracking-wider text-white/65 mb-1"
                              >
                                Pincode *
                              </label>
                              <input
                                id="checkout-pincode"
                                ref={pincodeInputRef}
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                autoComplete="postal-code"
                                value={customer.pincode}
                                onChange={(e) =>
                                  handleFieldChange(
                                    'pincode',
                                    e.target.value.replace(/\D/g, '').slice(0, 6)
                                  )
                                }
                                placeholder="110016"
                                className="w-full h-10 px-3.5 rounded-xl bg-white/8 border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#9AB8B2] font-mono-cap"
                              />
                              {fieldErrors.pincode && (
                                <p className="mt-1 font-mono-cap text-[10px] text-red-300">
                                  {fieldErrors.pincode}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor="checkout-notes"
                                className="block font-mono-cap text-[10px] uppercase tracking-wider text-white/65 mb-1"
                              >
                                Notes (optional)
                              </label>
                              <input
                                id="checkout-notes"
                                type="text"
                                value={customer.notes ?? ''}
                                onChange={(e) => handleFieldChange('notes', e.target.value)}
                                placeholder="Ring bell / UPI"
                                className="w-full h-10 px-3.5 rounded-xl bg-white/8 border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#9AB8B2]"
                              />
                            </div>
                          </div>
                        </form>
                      </>
                    )}
                  </div>

                  {/* Sticky Footer: Totals + Order on WhatsApp */}
                  <div className="px-6 py-5 border-t border-white/10 bg-[#090A0F] space-y-3 shrink-0">
                    {basket.length > 0 && (
                      <div className="space-y-1.5 font-mono-cap text-xs">
                        <div className="flex items-center justify-between text-white/65">
                          <span>Subtotal</span>
                          <span>{formatINR(totals.subtotal)}</span>
                        </div>
                        {totals.bundleSaving > 0 && (
                          <div className="flex items-center justify-between text-[#9AB8B2]">
                            <span>Bundle saving</span>
                            <span>Saved {formatINR(totals.bundleSaving)}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-sm font-bold text-white pt-1 border-t border-white/10">
                          <span>Total</span>
                          <span>{formatINR(totals.total)}</span>
                        </div>
                        <p className="text-[10px] text-white/45">
                          {SITE.shipping} Pay via UPI or Cash on Delivery on chat.
                        </p>
                      </div>
                    )}

                    <button
                      type={basket.length > 0 ? 'submit' : 'button'}
                      form={basket.length > 0 ? 'whatsapp-checkout-form' : undefined}
                      disabled={basket.length === 0}
                      className="w-full h-11 rounded-full bg-[#25D366] text-[#06180B] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:brightness-100"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>
                        Order on WhatsApp
                        {basket.length > 0 ? ` · ${formatINR(totals.total)}` : ''}
                      </span>
                    </button>
                  </div>
                </>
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
              role="dialog"
              aria-modal="true"
              aria-label="3-Pack bundle offer"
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

      {/* First dibs Modal -> WhatsApp early access (no email/backend) */}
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
              role="dialog"
              aria-modal="true"
              aria-label="Early access on WhatsApp"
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
              <p className="font-mono-cap text-xs text-white/70 mt-3 leading-relaxed">
                Message us directly on WhatsApp to join the early-access drop list for new flavours.
              </p>
              <a
                href={earlyAccessUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 w-full h-10 rounded-full bg-[#9AB8B2] text-[#090A0F] font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-2 hover:brightness-105 transition"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Get early access on WhatsApp</span>
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
