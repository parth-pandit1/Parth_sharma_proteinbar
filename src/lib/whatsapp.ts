import { SITE, formatINR } from '../config/site';
import { FLAVOURS } from '../data/flavours';
import { calcTotals, clampQty, getLineTotal, type CartLine } from './pricing';

export const MAX_WHATSAPP_MESSAGE_LENGTH = 1500;

export interface CustomerDetails {
  fullName: string;
  address: string;
  pincode: string;
  notes?: string;
}

function toTitleCase(name: string): string {
  return name
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getFlavourDisplayName(flavourId: string): string {
  const found = FLAVOURS.find((f) => f.id === flavourId);
  return found ? toTitleCase(found.name) : toTitleCase(flavourId.replace(/-/g, ' '));
}

export function generateOrderId(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `STR-${yy}${mm}${dd}-${rand}`;
}

export function mergeIdenticalLines(cart: readonly CartLine[]): CartLine[] {
  const map = new Map<string, CartLine>();
  for (const line of cart) {
    const key =
      line.kind === 'bundle'
        ? `bundle-${[...line.flavourIds].sort().join('+')}`
        : `single-${line.flavourId}`;
    const existing = map.get(key);
    if (existing) {
      map.set(key, {
        ...existing,
        qty: existing.qty + clampQty(line.qty),
      });
    } else {
      map.set(key, { ...line, id: key, qty: clampQty(line.qty) });
    }
  }
  return Array.from(map.values());
}

function formatCartLine(line: CartLine, index: number): string {
  const linePrice = formatINR(getLineTotal(line));
  if (line.kind === 'bundle') {
    const names = line.flavourIds.map(getFlavourDisplayName).join(', ');
    return `${index + 1}) ${SITE.bundle.size}-Pack (${names}) x${line.qty} = ${linePrice}`;
  }
  const name = getFlavourDisplayName(line.flavourId);
  return `${index + 1}) ${name} x${line.qty} = ${linePrice}`;
}

export function buildWhatsAppOrderMessage(
  cart: readonly CartLine[],
  customer: CustomerDetails,
  orderId = generateOrderId()
): string {
  const merged = mergeIdenticalLines(cart);
  const totals = calcTotals(merged);

  const cleanName = customer.fullName.trim();
  const cleanAddress = customer.address.trim();
  const cleanPincode = customer.pincode.trim();
  const cleanNotes = customer.notes?.trim() ?? '';

  const headerLines = [
    `Hi ${SITE.brandName}! I'd like to place an order.`,
    `Order ID: ${orderId}`,
    '----------',
  ];

  const footerLines = [
    '----------',
    `Total: ${formatINR(totals.total)} (delivery charges extra, confirmed on chat)`,
    '----------',
    `Name: ${cleanName}`,
    `Address: ${cleanAddress}, Pincode: ${cleanPincode}`,
  ];
  if (cleanNotes) {
    footerLines.push(`Notes: ${cleanNotes}`);
  }

  const itemLines = merged.map((line, idx) => formatCartLine(line, idx));
  const fullMessage = [...headerLines, ...itemLines, ...footerLines].join('\n');

  if (fullMessage.length <= MAX_WHATSAPP_MESSAGE_LENGTH) {
    return fullMessage;
  }

  // Enforce ~1500 character cap while preserving header, footer, and as many items as fit
  const headerText = headerLines.join('\n');
  const footerText = footerLines.join('\n');
  const budget = MAX_WHATSAPP_MESSAGE_LENGTH - headerText.length - footerText.length - 40;

  const kept: string[] = [];
  let used = 0;
  for (let i = 0; i < itemLines.length; i++) {
    const candidate = itemLines[i];
    if (used + candidate.length + 1 <= budget) {
      kept.push(candidate);
      used += candidate.length + 1;
    } else {
      const remaining = itemLines.length - i;
      kept.push(`... +${remaining} more item${remaining > 1 ? 's' : ''}`);
      break;
    }
  }

  return [headerText, ...kept, footerText].join('\n').slice(0, MAX_WHATSAPP_MESSAGE_LENGTH);
}

export function buildWhatsAppUrl(
  message: string,
  whatsappNumber = SITE.whatsappNumber
): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '919876543210';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function openWhatsAppUrl(url: string): void {
  const win = window.open(url, '_blank', 'noopener');
  if (!win) {
    window.location.href = url;
  }
}
