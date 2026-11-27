import { create } from 'zustand';
import { SITE } from '../config/site';
import { FLAVOURS } from '../data/flavours';

export type SectionId = 'flavors' | 'inside' | 'shop' | 'range';

export interface BasketItem {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  quantity: number;
  flavourIds: string[];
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
  basket: BasketItem[];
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
  addBundleToBasket: (flavourIds: string[]) => void;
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

export const useStore = create<AppState>((set, get) => ({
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
    const len = FLAVOURS.length;
    const next = ((idx % len) + len) % len;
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

  addSingleToBasket: (flavourId) => {
    const flavour = FLAVOURS.find((f) => f.id === flavourId);
    if (!flavour) return;
    set((s) => {
      const existing = s.basket.find((item) => item.id === `single-${flavourId}`);
      const nextBasket = existing
        ? s.basket.map((item) =>
            item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        : [
            ...s.basket,
            {
              id: `single-${flavourId}`,
              title: flavour.name,
              subtitle: `Single Bar · ${SITE.product.netWeight}`,
              price: SITE.product.mrpPerBag,
              quantity: 1,
              flavourIds: [flavourId],
            },
          ];
      return {
        basket: nextBasket,
        basketBounceId: s.basketBounceId + 1,
      };
    });
  },

  addBundleToBasket: (flavourIds) => {
    const names = flavourIds
      .map((id) => FLAVOURS.find((f) => f.id === id)?.name ?? id)
      .join(' · ');
    const sortedKey = [...flavourIds].sort().join('+');
    set((s) => {
      const id = `bundle-${sortedKey}`;
      const existing = s.basket.find((item) => item.id === id);
      const nextBasket = existing
        ? s.basket.map((item) =>
            item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        : [
            ...s.basket,
            {
              id,
              title: `${SITE.bundle.size}-PACK BUNDLE`,
              subtitle: names,
              price: SITE.bundle.price,
              quantity: 1,
              flavourIds,
            },
          ];
      return {
        basket: nextBasket,
        basketBounceId: s.basketBounceId + 1,
      };
    });
  },

  removeBasketItem: (id) =>
    set((s) => ({
      basket: s.basket.filter((item) => item.id !== id),
    })),

  clearBasket: () => set({ basket: [] }),
  setBasketOpen: (basketOpen) => set({ basketOpen }),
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
    if (picks.length < 3) return;
    addBundleToBasket(picks);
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
}));

export const getBasketCount = (basket: BasketItem[]) =>
  basket.reduce((sum, item) => sum + item.quantity, 0);
