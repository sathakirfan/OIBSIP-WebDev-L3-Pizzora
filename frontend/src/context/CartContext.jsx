import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AVAILABLE_COUPONS, calculateCartTotals } from '../data/customizationOptions';
import { useAuth } from './AuthContext';
import {
  addToCartApi,
  fetchCartApi,
  removeCartItemApi,
  updateCartItemApi,
} from '../services/shopApi';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'pizzora_cart_items';
const COUPON_STORAGE_KEY = 'pizzora_cart_coupon';

const isMongoId = (value) => /^[0-9a-fA-F]{24}$/.test(String(value || ''));

const readInitialCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const readInitialCoupon = () => {
  try {
    return localStorage.getItem(COUPON_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState(readInitialCart);
  const [couponCode, setCouponCode] = useState(readInitialCoupon);
  const [serverBill, setServerBill] = useState(null);

  const hydrateFromServerCart = useCallback((cart) => {
    if (!cart) return;
    setItems(cart.items || []);
    setCouponCode(cart.couponCode || '');
    setServerBill({
      subtotal: cart.subtotal,
      discount: cart.discount,
      deliveryFee: cart.deliveryFee,
      tax: cart.tax,
      total: cart.totalAmount,
    });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setServerBill(null);
      return;
    }

    let active = true;
    fetchCartApi()
      .then((res) => {
        if (!active) return;
        hydrateFromServerCart(res?.data?.cart);
      })
      .catch(() => {
        // Keep local state if cart fetch fails transiently
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, hydrateFromServerCart]);

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota issues
    }
  }, [items, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) return;
    try {
      localStorage.setItem(COUPON_STORAGE_KEY, couponCode);
    } catch {
      // Ignore storage quota issues
    }
  }, [couponCode, isAuthenticated]);

  const buildItemKey = (productId, customization) => {
    if (!customization) return productId;
    const vegIds = [...(customization.vegetables || [])]
      .map((v) => v.id || v._id)
      .sort()
      .join(',');
    return `custom:${customization.base?.id || customization.base?._id}:${
      customization.sauce?.id || customization.sauce?._id
    }:${customization.cheese?.id || customization.cheese?._id}:${vegIds}`;
  };

  const addItem = async (pizza, quantity = 1, customization = null) => {
    const isCustom = Boolean(customization);
    const hasMongoIds = isCustom
      ? isMongoId(customization.base?.id) &&
        isMongoId(customization.sauce?.id) &&
        isMongoId(customization.cheese?.id)
      : isMongoId(pizza._id);

    if (isAuthenticated && hasMongoIds) {
      try {
        const res = await addToCartApi(
          isCustom
            ? {
                isCustom: true,
                quantity,
                customization: {
                  baseId: customization.base.id,
                  sauceId: customization.sauce.id,
                  cheeseId: customization.cheese.id,
                  vegetableIds: (customization.vegetables || []).map((v) => v.id),
                },
              }
            : {
                productId: pizza._id,
                isCustom: false,
                quantity,
              }
        );
        hydrateFromServerCart(res?.data?.cart);
        return;
      } catch {
        // Fallback to local update if network call fails
      }
    }

    setItems((prev) => {
      const itemKey = buildItemKey(pizza._id, customization);
      const existingIndex = prev.findIndex((entry) => entry.itemKey === itemKey);

      if (existingIndex > -1) {
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? { ...entry, quantity: entry.quantity + quantity }
            : entry
        );
      }

      return [
        ...prev,
        {
          itemKey,
          productId: isCustom ? null : pizza._id,
          isCustom,
          name: pizza.name,
          price: pizza.price,
          image: pizza.image,
          category: pizza.category,
          isVegetarian: pizza.isVegetarian,
          customization,
          quantity,
        },
      ];
    });
  };

  const updateCustomItem = async (oldItemKey, updatedPizza, customization, quantity = 1) => {
    if (isAuthenticated) {
      try {
        await removeCartItemApi(encodeURIComponent(oldItemKey));
      } catch {
        // Ignore if item existed only locally
      }
      await addItem(updatedPizza, quantity, customization);
      return;
    }

    setItems((prev) => {
      const newKey = buildItemKey(updatedPizza._id, customization);
      const withoutOld = prev.filter((entry) => entry.itemKey !== oldItemKey);
      const existingIndex = withoutOld.findIndex((entry) => entry.itemKey === newKey);

      if (existingIndex > -1) {
        return withoutOld.map((entry, idx) =>
          idx === existingIndex
            ? { ...entry, quantity: entry.quantity + quantity }
            : entry
        );
      }

      return [
        ...withoutOld,
        {
          itemKey: newKey,
          productId: null,
          isCustom: true,
          name: updatedPizza.name,
          price: updatedPizza.price,
          image: updatedPizza.image,
          category: updatedPizza.category,
          isVegetarian: updatedPizza.isVegetarian,
          customization,
          quantity,
        },
      ];
    });
  };

  const updateQuantity = async (itemKey, quantity) => {
    if (quantity <= 0) {
      await removeItem(itemKey);
      return;
    }

    if (isAuthenticated) {
      try {
        const target = items.find((i) => i.itemKey === itemKey || i._id === itemKey);
        const targetId = target?._id || itemKey;
        const res = await updateCartItemApi(encodeURIComponent(targetId), quantity);
        hydrateFromServerCart(res?.data?.cart);
        return;
      } catch {
        // Fallback to local state
      }
    }

    setItems((prev) =>
      prev.map((entry) =>
        entry.itemKey === itemKey ? { ...entry, quantity } : entry
      )
    );
  };

  const removeItem = async (itemKey) => {
    if (isAuthenticated) {
      try {
        const target = items.find((i) => i.itemKey === itemKey || i._id === itemKey);
        const targetId = target?._id || itemKey;
        const res = await removeCartItemApi(encodeURIComponent(targetId));
        hydrateFromServerCart(res?.data?.cart);
        return;
      } catch {
        // Fallback to local state
      }
    }

    setItems((prev) => prev.filter((entry) => entry.itemKey !== itemKey));
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        const res = await removeCartItemApi('clear');
        hydrateFromServerCart(res?.data?.cart);
        return;
      } catch {
        // Fallback to local clear
      }
    }
    setItems([]);
    setCouponCode('');
    setServerBill(null);
  };

  const applyCoupon = async (rawCode) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: 'Please enter a coupon code.' };
    }
    const coupon = AVAILABLE_COUPONS[normalized];
    if (!coupon) {
      return { ok: false, message: `Coupon "${normalized}" is not valid.` };
    }
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (subtotal < coupon.minSubtotal) {
      return {
        ok: false,
        message: `${coupon.code} requires a minimum subtotal of ₹${coupon.minSubtotal}.`,
      };
    }

    if (isAuthenticated) {
      try {
        const res = await addToCartApi({
          action: 'apply-coupon',
          couponCode: coupon.code,
        });
        hydrateFromServerCart(res?.data?.cart);
      } catch {
        setCouponCode(coupon.code);
      }
    } else {
      setCouponCode(coupon.code);
    }

    return { ok: true, message: `${coupon.code} applied: ${coupon.description}` };
  };

  const removeCoupon = async () => {
    if (isAuthenticated) {
      try {
        const res = await addToCartApi({ action: 'remove-coupon' });
        hydrateFromServerCart(res?.data?.cart);
        return;
      } catch {
        // Fallback
      }
    }
    setCouponCode('');
  };

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetchCartApi();
      hydrateFromServerCart(res?.data?.cart);
    } catch {
      // Ignore transient errors
    }
  }, [isAuthenticated, hydrateFromServerCart]);

  const totals = useMemo(() => {
    const computed = calculateCartTotals(items, couponCode);
    if (serverBill && typeof serverBill.total === 'number') {
      return {
        ...computed,
        subtotal: serverBill.subtotal ?? computed.subtotal,
        discount: serverBill.discount ?? computed.discount,
        deliveryFee: serverBill.deliveryFee ?? computed.deliveryFee,
        tax: serverBill.tax ?? computed.tax,
        total: serverBill.total ?? computed.total,
      };
    }
    return computed;
  }, [items, couponCode, serverBill]);

  return (
    <CartContext.Provider
      value={{
        items,
        couponCode,
        addItem,
        updateCustomItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
        refreshCart,
        ...totals,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
