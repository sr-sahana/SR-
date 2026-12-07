import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { storefrontService } from '../../services/storefrontService';
import { getRecentlyViewedIds } from '../../lib/recentlyViewed';
import { ProductCard } from '../../components/storefront/ProductCard';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

export function AccountWishlistPage() {
  const { productIds } = useWishlist();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    storefrontService
      .listWishlistProducts(productIds)
      .then((list) => setProducts(list || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [productIds]);

  if (loading) {
    return <div className="h-48 rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />;
  }

  if (!products.length) {
    return (
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-10 text-center space-y-2">
        <h2 className="font-serif text-2xl text-ed-primary">Your Wishlist Is Empty</h2>
        <p className="text-sm text-ed-muted">Save favourite SR Clothing garments to compare and revisit later.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function RecentlyViewedPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = getRecentlyViewedIds();
    if (!ids.length) {
      setLoading(false);
      return;
    }
    storefrontService
      .listWishlistProducts(ids)
      .then((list) => {
        const orderMap = new Map(ids.map((id, idx) => [id, idx]));
        setProducts((list || []).sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99)));
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-48 rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />;
  }

  if (!products.length) {
    return (
      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-10 text-center space-y-2">
        <h2 className="font-serif text-2xl text-ed-primary">No Recently Viewed Pieces</h2>
        <p className="text-sm text-ed-muted">Garments you inspect in the catalogue will appear here.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

const EMPTY_ADDR = {
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: 'Karnataka',
  postal_code: '',
  country: 'India',
  address_type: 'home',
  is_default: false,
};

export function AccountAddressesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(EMPTY_ADDR);
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!user) return;
    storefrontService.listAddresses(user.id).then((res) => setAddresses(res || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await storefrontService.saveAddress(user.id, form);
      toast.success('Address saved.');
      setForm(EMPTY_ADDR);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await storefrontService.deleteAddress(user.id, id);
      toast.success('Address removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {addresses.map((addr) => (
          <div key={addr.id} className="rounded-2xl bg-ed-surface border border-ed-border p-5 flex justify-between gap-4">
            <div className="text-xs text-ed-secondary space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-ed-primary">{addr.full_name}</p>
                {addr.is_default && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-ed-accent/15 text-ed-accent-light border border-ed-border-strong">
                    Default
                  </span>
                )}
              </div>
              <p>{addr.address_line1} {addr.address_line2}</p>
              <p>{addr.city}, {addr.state} — {addr.postal_code}</p>
              <p className="text-ed-muted">{addr.phone}</p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(addr.id)}
              aria-label="Delete address"
              className="text-ed-muted hover:text-ed-error h-fit p-1.5"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleSave} className="rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-4">
        <h2 className="font-serif text-xl text-ed-primary">Add New Address</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Full Name *"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
          <input
            required
            placeholder="Phone Number *"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
          <input
            required
            placeholder="Address Line 1 *"
            value={form.address_line1}
            onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
            className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
          <input
            required
            placeholder="City *"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
          <input
            required
            placeholder="State *"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
          <input
            required
            placeholder="Postal Code *"
            value={form.postal_code}
            onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
            className="min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
          <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
              className="accent-[#C99A58]"
            />
            Set as default shipping address
          </label>
        </div>
        <EditorialButton type="submit" variant="primary" loading={saving}>
          Save Address
        </EditorialButton>
      </form>
    </div>
  );
}
