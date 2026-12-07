import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { storefrontService } from '../services/storefrontService';

const WishlistContext = createContext(null);
const GUEST_WISHLIST_KEY = 'sr_clothing_guest_wishlist';

function readGuestWishlist() {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestWishlist(ids) {
  try {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function WishlistProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [productIds, setProductIds] = useState([]);

  const loadWishlist = useCallback(async () => {
    if (authLoading) return;
    if (user) {
      try {
        const guest = readGuestWishlist();
        const dbIds = await storefrontService.getUserWishlistProductIds(user.id);
        if (guest.length > 0) {
          for (const pid of guest) {
            if (!dbIds.includes(pid)) {
              await storefrontService.toggleUserWishlist(user.id, pid, false);
            }
          }
          writeGuestWishlist([]);
          setProductIds(await storefrontService.getUserWishlistProductIds(user.id));
        } else {
          setProductIds(dbIds);
        }
      } catch {
        setProductIds(readGuestWishlist());
      }
    } else {
      setProductIds(readGuestWishlist());
    }
  }, [authLoading, user]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const isSaved = (productId) => productIds.includes(productId);

  const toggleWishlist = async (productId, productName = 'item') => {
    const currentlySaved = isSaved(productId);
    const next = currentlySaved
      ? productIds.filter((id) => id !== productId)
      : [...productIds, productId];
    setProductIds(next);

    if (user) {
      try {
        await storefrontService.toggleUserWishlist(user.id, productId, currentlySaved);
      } catch (err) {
        setProductIds(productIds);
        toast.error(err.message);
        return;
      }
    } else {
      writeGuestWishlist(next);
    }

    toast.success(currentlySaved ? `Removed ${productName} from wishlist.` : `Saved ${productName} to wishlist.`);
  };

  return (
    <WishlistContext.Provider
      value={{
        productIds,
        count: productIds.length,
        isSaved,
        toggleWishlist,
        refreshWishlist: loadWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
