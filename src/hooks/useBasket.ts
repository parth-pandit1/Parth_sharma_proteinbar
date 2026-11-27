import { calcTotals } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function useBasket() {
  const basket = useStore((s) => s.basket);
  const basketOpen = useStore((s) => s.basketOpen);
  const addSingleToBasket = useStore((s) => s.addSingleToBasket);
  const addBundleToBasket = useStore((s) => s.addBundleToBasket);
  const setLineQty = useStore((s) => s.setLineQty);
  const incrementLineQty = useStore((s) => s.incrementLineQty);
  const decrementLineQty = useStore((s) => s.decrementLineQty);
  const removeBasketItem = useStore((s) => s.removeBasketItem);
  const clearBasket = useStore((s) => s.clearBasket);
  const setBasketOpen = useStore((s) => s.setBasketOpen);

  const totals = calcTotals(basket);

  return {
    basket,
    count: totals.totalBars,
    subtotal: totals.subtotal,
    bundleSaving: totals.bundleSaving,
    total: totals.total,
    totals,
    basketOpen,
    addSingleToBasket,
    addBundleToBasket,
    setLineQty,
    incrementLineQty,
    decrementLineQty,
    removeBasketItem,
    clearBasket,
    setBasketOpen,
  };
}
