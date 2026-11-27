import { useStore, getBasketCount } from '../store/useStore';

export function useBasket() {
  const basket = useStore((s) => s.basket);
  const basketOpen = useStore((s) => s.basketOpen);
  const addSingleToBasket = useStore((s) => s.addSingleToBasket);
  const addBundleToBasket = useStore((s) => s.addBundleToBasket);
  const removeBasketItem = useStore((s) => s.removeBasketItem);
  const clearBasket = useStore((s) => s.clearBasket);
  const setBasketOpen = useStore((s) => s.setBasketOpen);

  const count = getBasketCount(basket);
  const subtotal = basket.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return {
    basket,
    count,
    subtotal,
    basketOpen,
    addSingleToBasket,
    addBundleToBasket,
    removeBasketItem,
    clearBasket,
    setBasketOpen,
  };
}
