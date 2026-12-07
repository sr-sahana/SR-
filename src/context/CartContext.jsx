import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { storefrontService } from '../services/storefrontService';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'sr_clothing_guest_cart';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i?.variant_id && i?.quantity > 0) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [rawItems, setRawItems] = useState([]);
  const [hydratedItems, setHydratedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const hydrate = useCallback(async (itemsList) => {
    if (!itemsList.length) {
      setHydratedItems([]);
      setLoading(false);
      return;
    }
    try {
      const variants = await storefrontService.hydrateVariantsByIds(itemsList.map((i) => i.variant_id));
      const variantMap = new Map(variants.map((v) => [v.id, v]));
      const merged = [];
      for (const entry of itemsList) {
        const variant = variantMap.get(entry.variant_id);
        if (!variant) continue;
        const unitPrice = Number(variant.price_override ?? variant.product.selling_price);
        const mrpPrice = variant.mrp_override ?? variant.product.mrp_price;
        const imgs = [...(variant.product.images || [])].sort((a, b) => {
          if (a.colour_id === variant.colour?.id && b.colour_id !== variant.colour?.id) return -1;
          if (b.colour_id === variant.colour?.id && a.colour_id !== variant.colour?.id) return 1;
          if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
          return (a.sort_order ?? 0) - (b.sort_order ?? 0);
        });
        merged.push({
          variant_id: variant.id,
          quantity: Math.min(entry.quantity, Math.max(1, variant.stock_quantity)),
          sku: variant.sku,
          stock_quantity: variant.stock_quantity,
          unitPrice,
          mrpPrice: mrpPrice ? Number(mrpPrice) : null,
          lineTotal: unitPrice * Math.min(entry.quantity, Math.max(1, variant.stock_quantity)),
          size: variant.size,
          colour: variant.colour,
          product: {
            id: variant.product.id,
            name: variant.product.name,
            slug: variant.product.slug,
            department: variant.product.department,
            imageUrl: imgs[0]?.image_url || null,
          },
        });
      }
      setHydratedItems(merged);
    } catch {
      setHydratedItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCart = useCallback(async () => {
    if (authLoading) return;
    setLoading(true);
    try {
      if (user) {
        const guest = readGuestCart();
        if (guest.length > 0) {
          const existing = await storefrontService.getUserCartItems(user.id);
          const map = new Map(existing.map((i) => [i.variant_id, i.quantity]));
          for (const g of guest) {
            await storefrontService.upsertUserCartItem(user.id, g.variant_id, (map.get(g.variant_id) || 0) + g.quantity);
          }
          writeGuestCart([]);
        }
        const dbItems = await storefrontService.getUserCartItems(user.id);
        setRawItems(dbItems);
        await hydrate(dbItems);
      } else {
        const guest = readGuestCart();
        setRawItems(guest);
        await hydrate(guest);
      }
    } catch {
      const guest = readGuestCart();
      setRawItems(guest);
      await hydrate(guest);
    }
  }, [authLoading, user, hydrate]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addItem = async (variantId, quantity = 1, openDrawer = true) => {
    const qty = Math.max(1, Number(quantity || 1));
    const current = rawItems.find((i) => i.variant_id === variantId)?.quantity || 0;
    const nextQty = current + qty;
    const nextRaw = rawItems.some((i) => i.variant_id === variantId)
      ? rawItems.map((i) => (i.variant_id === variantId ? { ...i, quantity: nextQty } : i))
      : [...rawItems, { variant_id: variantId, quantity: nextQty }];

    setRawItems(nextRaw);
    if (user) {
      await storefrontService.upsertUserCartItem(user.id, variantId, nextQty);
    } else {
      writeGuestCart(nextRaw);
    }
    await hydrate(nextRaw);
    if (openDrawer) setDrawerOpen(true);
  };

  const updateQuantity = async (variantId, quantity) => {
    if (quantity <= 0) {
      return removeItem(variantId);
    }
    const nextRaw = rawItems.map((i) => (i.variant_id === variantId ? { ...i, quantity } : i));
    setRawItems(nextRaw);
    if (user) {
      await storefrontService.upsertUserCartItem(user.id, variantId, quantity);
    } else {
      writeGuestCart(nextRaw);
    }
    await hydrate(nextRaw);
  };

  const removeItem = async (variantId) => {
    const nextRaw = rawItems.filter((i) => i.variant_id !== variantId);
    setRawItems(nextRaw);
    if (user) {
      await storefrontService.removeUserCartItem(user.id, variantId);
    } else {
      writeGuestCart(nextRaw);
    }
    await hydrate(nextRaw);
  };

  const clearCart = async () => {
    setRawItems([]);
    setHydratedItems([]);
    if (user) {
      await storefrontService.clearUserCart(user.id);
    } else {
      writeGuestCart([]);
    }
  };

  const itemCount = hydratedItems.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = hydratedItems.reduce((sum, i) => sum + i.lineTotal, 0);

  return (
    <CartContext.Provider
      value={{
        items: hydratedItems,
        rawItems,
        itemCount,
        subtotal,
        loading,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart: loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
