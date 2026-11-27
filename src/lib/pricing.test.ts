import { describe, expect, it, beforeEach, vi } from 'vitest';
import { calcTotals, clampQty, type CartLine } from './pricing';

describe('calcTotals', () => {
  it('returns zeroes for an empty cart', () => {
    expect(calcTotals([])).toEqual({
      totalBars: 0,
      singleBars: 0,
      bundleCount: 0,
      mrpSubtotal: 0,
      subtotal: 0,
      bundleSaving: 0,
      total: 0,
    });
  });

  it('calculates single bars across multiple flavours and repeated quantities', () => {
    const cart: CartLine[] = [
      { id: 'single-salted-caramel', kind: 'single', flavourId: 'salted-caramel', qty: 2 },
      { id: 'single-mint-chip', kind: 'single', flavourId: 'mint-chip', qty: 1 },
      { id: 'single-berry-oat', kind: 'single', flavourId: 'berry-oat', qty: 3 },
    ];
    expect(calcTotals(cart)).toEqual({
      totalBars: 6,
      singleBars: 6,
      bundleCount: 0,
      mrpSubtotal: 720,
      subtotal: 720,
      bundleSaving: 0,
      total: 720,
    });
  });

  it('calculates mixed carts with single bags and 3-pack bundles accurately', () => {
    const cart: CartLine[] = [
      { id: 'single-salted-caramel', kind: 'single', flavourId: 'salted-caramel', qty: 2 },
      { id: 'single-mint-chip', kind: 'single', flavourId: 'mint-chip', qty: 1 },
      {
        id: 'bundle-berry-oat+mint-chip+strawberry',
        kind: 'bundle',
        flavourIds: ['berry-oat', 'mint-chip', 'strawberry'],
        qty: 1,
      },
    ];
    expect(calcTotals(cart)).toEqual({
      totalBars: 6,
      singleBars: 3,
      bundleCount: 1,
      mrpSubtotal: 720,
      subtotal: 660,
      bundleSaving: 60,
      total: 660,
    });
  });

  it('calculates multiple bundles and enforces min 1 / max 20 quantity bounds', () => {
    expect(clampQty(0)).toBe(1);
    expect(clampQty(-5)).toBe(1);
    expect(clampQty(25)).toBe(20);

    const cart: CartLine[] = [
      { id: 'single-peanut-cocoa', kind: 'single', flavourId: 'peanut-cocoa', qty: 25 },
      {
        id: 'bundle-berry-oat+mint-chip+strawberry',
        kind: 'bundle',
        flavourIds: ['berry-oat', 'mint-chip', 'strawberry'],
        qty: 2,
      },
    ];
    expect(calcTotals(cart)).toEqual({
      totalBars: 26, // 20 single + 2*3 bundle
      singleBars: 20,
      bundleCount: 2,
      mrpSubtotal: 3120, // 20*120 + 6*120
      subtotal: 3000, // 20*120 + 2*300
      bundleSaving: 120,
      total: 3000,
    });
  });
});

describe('Zustand cart persistence & actions', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    vi.resetModules();
  });

  it('persists added singles and bundles and increments identical flavours', async () => {
    const { useStore, getBasketCount } = await import('../store/useStore');
    const s = useStore.getState();
    s.clearBasket();

    s.addSingleToBasket('salted-caramel');
    s.addSingleToBasket('salted-caramel');
    s.addSingleToBasket('mint-chip');
    s.addBundleToBasket(['berry-oat', 'mint-chip', 'strawberry']);

    const state = useStore.getState();
    expect(state.basket).toHaveLength(3);
    expect(state.basket[0]).toMatchObject({ kind: 'single', flavourId: 'salted-caramel', qty: 2 });
    expect(getBasketCount(state.basket)).toBe(6);

    const saved = window.localStorage.getItem('stride-cart-v1');
    expect(saved).toContain('salted-caramel');
    expect(saved).toContain('berry-oat');
  });
});
