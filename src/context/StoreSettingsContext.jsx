import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storefrontService } from '../services/storefrontService';

const StoreSettingsContext = createContext(null);

const DEFAULT_STORE_PROFILE = {
  brand_name: 'SR Clothing',
  tagline: 'Style beyond seasons.',
  location: 'Udupi, Karnataka, India',
  currency: 'INR',
  currency_symbol: '₹',
  support_email: '',
  support_phone: '',
  address: '',
};

export function StoreSettingsProvider({ children }) {
  const [data, setData] = useState({
    categories: [],
    brandLines: [],
    sizes: [],
    colours: [],
    siteContent: {},
    allContentRows: [],
    businessSettings: { store_profile: DEFAULT_STORE_PROFILE },
    shippingMethods: [],
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await storefrontService.getStoreBootstrap();
      setData({
        categories: res.categories || [],
        brandLines: res.brandLines || [],
        sizes: res.sizes || [],
        colours: res.colours || [],
        siteContent: res.siteContent || {},
        allContentRows: res.allContentRows || [],
        businessSettings: {
          ...res.businessSettings,
          store_profile: {
            ...DEFAULT_STORE_PROFILE,
            ...(res.businessSettings?.store_profile || {}),
          },
        },
        shippingMethods: res.shippingMethods || [],
      });
    } catch {
      // Keep safe defaults if Supabase is not initialized yet
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <StoreSettingsContext.Provider value={{ ...data, loading, refresh }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const ctx = useContext(StoreSettingsContext);
  if (!ctx) throw new Error('useStoreSettings must be used within StoreSettingsProvider');
  return ctx;
}
