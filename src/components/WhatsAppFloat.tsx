import { SITE } from '../config/site';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import { useStore } from '../store/useStore';
import { WhatsAppIcon } from './Icons';

export function WhatsAppFloat() {
  const basketOpen = useStore((s) => s.basketOpen);
  const productDetailsOpen = useStore((s) => s.productDetailsFlavourId !== null);

  if (basketOpen || productDetailsOpen) return null;

  const chatUrl = buildWhatsAppUrl(`Hi ${SITE.brandName}! I have a question.`);

  return (
    <a
      href={chatUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with STRIDE on WhatsApp"
      className="fixed bottom-3.5 right-3.5 sm:bottom-4 sm:right-4 z-40 h-9 px-2.5 sm:px-3.5 rounded-full bg-[#090A0F]/85 text-white border border-white/20 backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.3)] flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform duration-200"
    >
      <span className="w-5 h-5 rounded-full bg-[#25D366] text-[#06180B] flex items-center justify-center shrink-0">
        <WhatsAppIcon className="w-3 h-3" />
      </span>
      <span className="hidden sm:inline font-mono-cap text-[10px] uppercase tracking-[0.06em]">
        Chat
      </span>
    </a>
  );
}
