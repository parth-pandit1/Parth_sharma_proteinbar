import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { SITE } from '../config/site';
import { calcTotals, clampQty, type CartLine } from '../lib/pricing';
import { safeStorageGet, safeStorageRemove, safeStorageSet } from '../lib/storage';

export type SectionId = 'flavors' | 'inside' | 'shop' | 'range';
export type BasketItem = CartLine;

const CART_STORAGE_KEY = 'stride-cart-v1';

const safeStateStorage: StateStorage = {
  getItem: (name) => safeStorageGet(name),
  setItem: (name, value) => safeStorageSet(name, value),
  removeItem: (name) => safeStorageRemove(name),
};

let autoOpenTimer: ReturnType<typeof setTimeout> | null = null;

export function cancelScheduledDrawerOpen() {
  if (autoOpenTimer !== null) {
    clearTimeout(autoOpenTimer);
    autoOpenTimer = null;
  }
}

export function scheduleDrawerOpen(delayMs = 740) {
  cancelScheduledDrawerOpen();
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delay = prefersReduced ? 80 : delayMs;
  autoOpenTimer = setTimeout(() => {
    autoOpenTimer = null;
    useStore.getState().setBasketOpen(true);
  }, delay);
}

interface AppState {
  activeFlavourIndex: number;
  prevFlavourIndex: number;
  flavourTransitionId: number;
  activeSection: SectionId;
  insideStep: number;
  autoplay: boolean;
  loaderDone: boolean;
  loadProgress: number;
  basket: CartLine[];
  basketBounceId: number;
  basketOpen: boolean;
  promoOpen: boolean;
  waitlistOpen: boolean;
  productDetailsFlavourId: string | null;
  builderSlots: (string | null)[];
  builderLatestPickId: string | null;
  builderStatus: 'idle' | 'added';

  setFlavourIndex: (idx: number) => void;
  nextFlavour: () => void;
  prevFlavour: () => void;
  setActiveSection: (section: SectionId) => void;
  setInsideStep: (step: number) => void;
  toggleAutoplay: () => void;
  setAutoplay: (val: boolean) => void;
  setLoadProgress: (p: number) => void;
  setLoaderDone: (done: boolean) => void;

  addSingleToBasket: (flavourId: string) => void;
  addBundleToBasket: (flavourIds: [string, string, string]) => void;
  setLineQty: (id: string, qty: number) => void;
  incrementLineQty: (id: string) => void;
  decrementLineQty: (id: string) => void;
  removeBasketItem: (id: string) => void;
  clearBasket: () => void;
  setBasketOpen: (open: boolean) => void;
  setPromoOpen: (open: boolean) => void;
  setWaitlistOpen: (open: boolean) => void;
  openProductDetails: (flavourId: string) => void;
  closeProductDetails: () => void;

  pickBuilderFlavour: (flavourId: string) => void;
  removeBuilderSlot: (slotIndex: number) => void;
  commitBuilderToCart: () => void;
  resetBuilderAfterAdded: () => void;
}

const FLAVOUR_COUNT = 5;

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeFlavourIndex: 1, // Berry Oat ('02') matches initial video state
      prevFlavourIndex: 1,
      flavourTransitionId: 0,
      activeSection: 'flavors',
      insideStep: 0,
      autoplay: false,
      loaderDone: false,
      loadProgress: 0,
      basket: [],
      basketBounceId: 0,
      basketOpen: false,
      promoOpen: false,
      waitlistOpen: false,
      productDetailsFlavourId: null,
      builderSlots: [null, null, null],
      builderLatestPickId: null,
      builderStatus: 'idle',

      setFlavourIndex: (idx) => {
        const next = ((idx % FLAVOUR_COUNT) + FLAVOUR_COUNT) % FLAVOUR_COUNT;
        const current = get().activeFlavourIndex;
        if (next === current) return;
        set((s) => ({
          prevFlavourIndex: current,
          activeFlavourIndex: next,
          flavourTransitionId: s.flavourTransitionId + 1,
        }));
      },

      nextFlavour: () => {
        const { activeFlavourIndex, setFlavourIndex } = get();
        setFlavourIndex(activeFlavourIndex + 1);
      },

      prevFlavour: () => {
        const { activeFlavourIndex, setFlavourIndex } = get();
        setFlavourIndex(activeFlavourIndex - 1);
      },

      setActiveSection: (activeSection) => set({ activeSection }),
      setInsideStep: (insideStep) => set({ insideStep }),
      toggleAutoplay: () => set((s) => ({ autoplay: !s.autoplay })),
      setAutoplay: (autoplay) => set({ autoplay }),
      setLoadProgress: (loadProgress) => set({ loadProgress }),
      setLoaderDone: (loaderDone) => set({ loaderDone }),

      addSingleToBasket: (flavourId) =>
        set((s) => {
          const id = `single-${flavourId}`;
          const existing = s.basket.find((item) => item.id === id);
          const nextBasket = existing
            ? s.basket.map((item) =>
                item.id === id ? { ...item, qty: clampQty(item.qty + 1) } : item
              )
            : [
                ...s.basket,
                {
                  id,
                  kind: 'single' as const,
                  flavourId,
                  qty: 1,
                },
              ];
          return {
            basket: nextBasket,
            basketBounceId: s.basketBounceId + 1,
          };
        }),

      addBundleToBasket: (flavourIds) =>
        set((s) => {
          const sortedKey = [...flavourIds].sort().join('+');
          const id = `bundle-${sortedKey}`;
          const existing = s.basket.find((item) => item.id === id);
          const nextBasket = existing
            ? s.basket.map((item) =>
                item.id === id ? { ...item, qty: clampQty(item.qty + 1) } : item
              )
            : [
                ...s.basket,
                {
                  id,
                  kind: 'bundle' as const,
                  flavourIds,
                  qty: 1,
                },
              ];
          return {
            basket: nextBasket,
            basketBounceId: s.basketBounceId + 1,
          };
        }),

      setLineQty: (id, qty) =>
        set((s) => ({
          basket: s.basket.map((item) =>
            item.id === id ? { ...item, qty: clampQty(qty) } : item
          ),
        })),

      incrementLineQty: (id) =>
        set((s) => ({
          basket: s.basket.map((item) =>
            item.id === id ? { ...item, qty: clampQty(item.qty + 1) } : item
          ),
        })),

      decrementLineQty: (id) =>
        set((s) => ({
          basket: s.basket.map((item) =>
            item.id === id ? { ...item, qty: clampQty(item.qty - 1) } : item
          ),
        })),

      removeBasketItem: (id) =>
        set((s) => ({
          basket: s.basket.filter((item) => item.id !== id),
        })),

      clearBasket: () => set({ basket: [] }),

      setBasketOpen: (basketOpen) => {
        if (!basketOpen) cancelScheduledDrawerOpen();
        set({ basketOpen });
      },

      setPromoOpen: (promoOpen) => set({ promoOpen }),
      setWaitlistOpen: (waitlistOpen) => set({ waitlistOpen }),
      openProductDetails: (flavourId) => set({ productDetailsFlavourId: flavourId }),
      closeProductDetails: () => set({ productDetailsFlavourId: null }),

      pickBuilderFlavour: (flavourId) =>
        set((s) => {
          if (s.builderStatus === 'added') return s;
          const emptyIdx = s.builderSlots.findIndex((slot) => slot === null);
          if (emptyIdx === -1) return s;
          const nextSlots = [...s.builderSlots];
          nextSlots[emptyIdx] = flavourId;
          return {
            builderSlots: nextSlots,
            builderLatestPickId: flavourId,
          };
        }),

      removeBuilderSlot: (slotIndex) =>
        set((s) => {
          if (s.builderStatus === 'added') return s;
          const nextSlots = [...s.builderSlots];
          nextSlots[slotIndex] = null;
          const remaining = nextSlots.filter((x): x is string => x !== null);
          return {
            builderSlots: nextSlots,
            builderLatestPickId: remaining.length > 0 ? remaining[remaining.length - 1] : null,
          };
        }),

      commitBuilderToCart: () => {
        const { builderSlots, addBundleToBasket } = get();
        const picks = builderSlots.filter((x): x is string => x !== null);
        if (picks.length < SITE.bundle.size) return;
        addBundleToBasket([picks[0], picks[1], picks[2]]);
        set({
          builderStatus: 'added',
          builderSlots: [null, null, null],
          builderLatestPickId: null,
        });
      },

      resetBuilderAfterAdded: () =>
        set({
          builderStatus: 'idle',
        }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStateStorage),
      partialize: (state) => ({ basket: state.basket }),
    }
  )
);

export const getBasketCount = (basket: readonly CartLine[]) =>
  calcTotals(basket).totalBars;
