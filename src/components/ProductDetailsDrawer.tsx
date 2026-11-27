import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE, formatINR } from '../config/site';
import { FLAVOURS, type FlavourClaim } from '../data/flavours';
import { useStore } from '../store/useStore';
import {
  BoltIcon,
  CloseIcon,
  LeafIcon,
  MuscleIcon,
  NoPreservativesIcon,
  VegMarkIcon,
} from './Icons';

function ClaimIcon({ icon }: { icon: FlavourClaim['icon'] }) {
  switch (icon) {
    case 'leaf':
      return <LeafIcon className="w-4 h-4" />;
    case 'bolt':
      return <BoltIcon className="w-4 h-4" />;
    case 'muscle':
      return <MuscleIcon className="w-4 h-4" />;
    case 'no-preservatives':
      return <NoPreservativesIcon className="w-4 h-4" />;
  }
}

export function ProductDetailsDrawer() {
  const flavourId = useStore((s) => s.productDetailsFlavourId);
  const closeProductDetails = useStore((s) => s.closeProductDetails);

  const flavour = flavourId ? FLAVOURS.find((f) => f.id === flavourId) ?? null : null;

  useEffect(() => {
    if (!flavour) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProductDetails();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [flavour, closeProductDetails]);

  return (
    <AnimatePresence>
      {flavour && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[105] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={closeProductDetails}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={`${flavour.name} product details`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] text-[#3B2005] shadow-2xl border border-[#7A4E1D]/30"
            style={{
              background:
                'linear-gradient(155deg, #F8DDA0 0%, #EEC56F 52%, #E2AF4E 100%)',
            }}
          >
            {/* Top Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#F5D387]/90 backdrop-blur-sm border-b border-[#6C4114]/20">
              <div>
                <p className="font-display text-lg tracking-[0.04em] leading-none">
                  {SITE.brandName}
                </p>
                <p className="font-mono-cap text-[11px] uppercase tracking-[0.08em] text-[#57310B] mt-1">
                  {flavour.name} — {SITE.product.type}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close product details"
                onClick={closeProductDetails}
                className="w-9 h-9 rounded-full border border-[#4A2908]/30 bg-white/35 text-[#3B2005] flex items-center justify-center hover:bg-white/65 transition cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Pack-Back Styled Content */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-[12px]">
              {/* Left Column: Nutrition Facts & Ingredients */}
              <div className="md:col-span-7 space-y-4">
                <div className="border border-[#432107] rounded-md overflow-hidden bg-[#FCEBC0]/65">
                  <div className="bg-[#432107] text-[#FFF8EC] px-3 py-2">
                    <h3 className="font-display text-[13px] tracking-[0.04em] uppercase leading-tight">
                      NUTRITION FACTS
                    </h3>
                    <p className="text-[11px] opacity-85">
                      (Approx. Values per {SITE.product.netWeight})
                    </p>
                  </div>
                  <table className="w-full border-collapse text-[12px]">
                    <tbody>
                      {flavour.nutritionFacts.map((row) => (
                        <tr
                          key={row.label}
                          className="border-t border-[#7A4E1D]/35 last:border-b-0"
                        >
                          <td
                            className={`py-1.5 pr-2 ${
                              row.indent ? 'pl-6 text-[#5B350F]' : 'pl-3 font-semibold'
                            }`}
                          >
                            {row.label}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono-cap font-semibold border-l border-[#7A4E1D]/30 w-[96px]">
                            {row.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h4 className="font-bold uppercase tracking-wide text-[11px]">
                    INGREDIENTS:
                  </h4>
                  <p className="leading-relaxed mt-1 text-[#3B2005]/90">
                    {flavour.ingredients}
                  </p>
                </div>

                <div className="text-[11.5px] leading-relaxed">
                  <p>
                    <strong className="uppercase">CONTAINS:</strong> {flavour.contains}
                  </p>
                  <p className="mt-0.5 text-[#3B2005]/90">{flavour.mayContain}</p>
                </div>

                <div className="pt-2 border-t border-[#6C4114]/25 flex items-center justify-between gap-3">
                  <span className="font-bold text-[11px] tracking-[0.06em] uppercase">
                    {SITE.motto}
                  </span>
                  {SITE.product.vegetarian && (
                    <div className="flex items-center gap-2">
                      <VegMarkIcon className="w-5 h-5 shrink-0" />
                      <span className="text-[10px] font-bold uppercase leading-tight">
                        100%
                        <br />
                        VEGETARIAN
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#6C4114]/25 text-[11px] leading-relaxed space-y-0.5">
                  <p className="font-bold">Manufactured &amp; Marketed by:</p>
                  <p className="font-semibold">{SITE.legalName}</p>
                  <p>{SITE.address}</p>
                  <p className="pt-1">
                    {SITE.phone} · {SITE.email} · {SITE.website}
                  </p>
                  {SITE.fssaiLicense && (
                    <p className="pt-0.5 font-mono-cap">FSSAI Lic. No.: {SITE.fssaiLicense}</p>
                  )}
                </div>
              </div>

              {/* Right Column: Claims, Storage, Net Wt & MRP */}
              <div className="md:col-span-5 flex flex-col justify-between gap-5 md:border-l md:border-[#6C4114]/25 md:pl-5">
                <div className="space-y-3">
                  {flavour.claims.map((claim) => (
                    <div
                      key={claim.label}
                      className="flex items-center gap-3 pb-2.5 border-b border-[#6C4114]/20"
                    >
                      <span className="w-9 h-9 rounded-full border-[1.75px] border-[#3B2005] flex items-center justify-center shrink-0">
                        <ClaimIcon icon={claim.icon} />
                      </span>
                      <span className="font-bold text-[11px] uppercase tracking-[0.03em] leading-tight">
                        {claim.label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <p className="font-display text-[13px] uppercase text-center tracking-wide border-y border-[#6C4114]/25 py-2.5">
                    {SITE.tagline}
                  </p>

                  <p className="text-[11px] uppercase leading-snug font-medium">
                    {flavour.storage}
                  </p>

                  <div className="rounded-lg border-[1.5px] border-[#3B2005] px-3 py-2 text-center font-bold text-[13px] tracking-wide">
                    NET WT. : {SITE.product.netWeight}
                  </div>

                  <div className="rounded-lg bg-[#FCEBC0]/75 border border-[#7A4E1D]/30 px-3 py-2.5">
                    <p className="font-bold text-[13px]">
                      MRP {formatINR(SITE.product.mrpPerBag, 2)}
                    </p>
                    {SITE.product.pricesInclusiveOfAllTaxes && (
                      <p className="text-[11px] text-[#5B350F]">(Incl. of all taxes)</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
