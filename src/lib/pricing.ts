import { SITE } from '../config/site';

export const MIN_LINE_QTY = 1;
export const MAX_LINE_QTY = 20;

export type CartLine =
  | {
      id: string;
      kind: 'single';
      flavourId: string;
      qty: number;
    }
  | {
      id: string;
      kind: 'bundle';
      flavourIds: [string, string, string];
      qty: number;
    };

export interface CartTotals {
  totalBars: number;
  singleBars: number;
  bundleCount: number;
  mrpSubtotal: number;
  subtotal: number;
  bundleSaving: number;
  total: number;
}

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return MIN_LINE_QTY;
  return Math.max(MIN_LINE_QTY, Math.min(MAX_LINE_QTY, Math.round(qty)));
}

export function getLineUnitPrice(line: CartLine): number {
  return line.kind === 'bundle' ? SITE.bundle.price : SITE.product.mrpPerBag;
}

export function getLineTotal(line: CartLine): number {
  return getLineUnitPrice(line) * clampQty(line.qty);
}

export function getLineBars(line: CartLine): number {
  const qty = clampQty(line.qty);
  return line.kind === 'bundle' ? qty * SITE.bundle.size : qty;
}

export function calcTotals(cart: readonly CartLine[]): CartTotals {
  let totalBars = 0;
  let singleBars = 0;
  let bundleCount = 0;
  let subtotal = 0;
  let bundleSaving = 0;

  for (const line of cart) {
    const qty = clampQty(line.qty);
    if (line.kind === 'bundle') {
      bundleCount += qty;
      totalBars += qty * SITE.bundle.size;
      subtotal += qty * SITE.bundle.price;
      bundleSaving += qty * SITE.bundle.saving;
    } else {
      singleBars += qty;
      totalBars += qty;
      subtotal += qty * SITE.product.mrpPerBag;
    }
  }

  return {
    totalBars,
    singleBars,
    bundleCount,
    mrpSubtotal: subtotal + bundleSaving,
    subtotal,
    bundleSaving,
    total: subtotal,
  };
}
