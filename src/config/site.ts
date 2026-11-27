/**
 * Single source of truth for STRIDE business details, WhatsApp ordering number,
 * product pricing, bundle settings, and client-side discount codes.
 *
 * - WhatsApp number: set VITE_WHATSAPP_NUMBER in .env (digits + country code,
 *   e.g. 919876543210), or edit the fallback string below.
 * - Single bar price: edit `SITE.product.mrpPerBag`.
 * - 3-Pack bundle size, price & saving: edit `SITE.bundle`.
 */
const rawWhatsAppNumber = (import.meta.env?.VITE_WHATSAPP_NUMBER as string | undefined) ?? '';
const sanitizedWhatsAppNumber = rawWhatsAppNumber.replace(/\D/g, '') || '919876543210';

export interface DiscountCode {
  code: string;
  percent: number;
}

export const SITE = {
  brandName: 'STRIDE',
  tagline: 'A SMARTER SNACK FOR A STRONGER YOU',
  motto: 'FUEL • PERFORM • REPEAT',
  legalName: 'Stride Nutrition Pvt. Ltd.',
  address: 'B-12, Green Park Industrial Area, New Delhi – 110016, India',
  phone: '+91 98765 43210',
  email: 'hello@stride.in',
  website: 'www.stride.in',
  whatsappNumber: sanitizedWhatsAppNumber,
  fssaiLicense: '',
  product: {
    netWeight: '50 g',
    type: 'Plant Protein Bar',
    vegetarian: true,
    mrpPerBag: 120,
    pricesInclusiveOfAllTaxes: true,
  },
  bundle: {
    size: 3,
    price: 300,
    saving: 60,
  },
  discountCodes: [{ code: 'FIRST10', percent: 10 }] as DiscountCode[],
  shipping: 'Delivery charges are confirmed on WhatsApp.',
  paymentOptions: ['UPI (QR/ID shared on WhatsApp)', 'Cash on Delivery'] as const,
} as const;

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, decimals: 0 | 2 = 0): string {
  return decimals === 2
    ? inrDecimalFormatter.format(amount)
    : inrWholeFormatter.format(Math.round(amount));
}
