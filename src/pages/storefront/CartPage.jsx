import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { formatINR } from '../../lib/formatters';
import { EditorialButton, ServiceAssurance } from '../../components/storefront/EditorialPrimitives';

export function CartPage() {
  const { items, itemCount, subtotal, loading, updateQuantity, removeItem } = useCart();
  const { toggleWishlist, isSaved } = useWishlist();
  const { shippingMethods } = useStoreSettings();
  const navigate = useNavigate();

  const freeThresholdMethod = shippingMethods.find((m) => m.free_above_amount && Number(m.free_above_amount) > 0);
  const threshold = freeThresholdMethod ? Number(freeThresholdMethod.free_above_amount) : null;
  const remainingForFreeShipping = threshold ? Math.max(0, threshold - subtotal) : null;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12 space-y-8">
      <div className="border-b border-ed-border pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-ed-muted flex items-center gap-2 mb-3">
          <Link to="/" className="hover:text-ed-accent-light">Home</Link>
          <span>/</span>
          <span className="text-ed-secondary">Shopping Bag</span>
        </nav>
        <h1 className="font-serif text-3xl sm:text-4xl text-ed-primary">Shopping Bag</h1>
        <p className="text-sm text-ed-muted mt-1 tabular-nums">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-[24px] bg-ed-surface border border-ed-border p-12 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 mx-auto text-ed-muted opacity-50" aria-hidden="true" />
          <h2 className="font-serif text-2xl text-ed-primary">Your shopping bag is currently empty</h2>
          <p className="text-sm text-ed-muted max-w-md mx-auto">
            Browse our Men, Women, and Kids collections to discover refined wardrobe essentials.
          </p>
          <EditorialButton variant="primary" size="lg" onClick={() => navigate('/shop')}>
            Continue Shopping
          </EditorialButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {threshold && (
              <div className="p-4 rounded-2xl bg-ed-surface border border-ed-border-strong text-xs text-ed-secondary">
                {remainingForFreeShipping === 0 ? (
                  <span className="text-ed-success font-medium">
                    Your order qualifies for free {freeThresholdMethod.name}.
                  </span>
                ) : (
                  <span>
                    Add <strong className="text-ed-accent-light tabular-nums">{formatINR(remainingForFreeShipping)}</strong> more to qualify for free {freeThresholdMethod.name}.
                  </span>
                )}
              </div>
            )}

            {items.map((item) => {
              const saved = isSaved(item.product.id);
              return (
                <div
                  key={item.variant_id}
                  className="flex flex-col sm:flex-row gap-4 p-4 sm:p-5 rounded-2xl bg-ed-surface border border-ed-border"
                >
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="w-24 h-32 rounded-xl overflow-hidden bg-ed-canvas-soft border border-ed-border shrink-0"
                  >
                    {item.product.imageUrl && (
                      <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                    )}
                  </Link>

                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link
                          to={`/product/${item.product.slug}`}
                          className="font-serif text-lg text-ed-primary hover:text-ed-accent-light"
                        >
                          {item.product.name}
                        </Link>
                        <p className="text-xs text-ed-muted mt-1">
                          Colour: <span className="text-ed-secondary">{item.colour?.name}</span> • Size:{' '}
                          <span className="text-ed-secondary">{item.size?.code}</span> • SKU:{' '}
                          <span className="tabular-nums">{item.sku}</span>
                        </p>
                      </div>
                      <span className="text-base font-semibold text-ed-primary tabular-nums">
                        {formatINR(item.lineTotal)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-ed-border/60">
                      <div className="inline-flex items-center rounded-xl border border-ed-border bg-ed-surface-raised">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variant_id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-10 h-10 flex items-center justify-center text-ed-secondary hover:text-ed-primary"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-sm tabular-nums text-ed-primary">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variant_id, Math.min(item.stock_quantity, item.quantity + 1))}
                          aria-label="Increase quantity"
                          className="w-10 h-10 flex items-center justify-center text-ed-secondary hover:text-ed-primary"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleWishlist(item.product.id, item.product.name)}
                          className="inline-flex items-center gap-1.5 text-ed-secondary hover:text-ed-accent-light"
                        >
                          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current text-ed-accent' : ''}`} />
                          {saved ? 'Saved in Wishlist' : 'Save for Later'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variant_id)}
                          className="inline-flex items-center gap-1.5 text-ed-muted hover:text-ed-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 rounded-[24px] bg-ed-surface border border-ed-border p-6 space-y-5 shadow-ed sticky top-24">
            <h2 className="font-serif text-2xl text-ed-primary">Order Summary</h2>
            <div className="space-y-3 text-sm border-b border-ed-border pb-4">
              <div className="flex justify-between text-ed-secondary">
                <span>Subtotal ({itemCount} items)</span>
                <span className="tabular-nums text-ed-primary font-medium">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-ed-muted text-xs">
                <span>Delivery & Applicable Tax</span>
                <span>Calculated at checkout</span>
              </div>
            </div>

            <EditorialButton variant="primary" size="lg" className="w-full" onClick={() => navigate('/checkout')}>
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </EditorialButton>

            <Link to="/shop" className="block text-center text-xs text-ed-secondary hover:text-ed-accent-light">
              Continue Shopping
            </Link>
          </aside>
        </div>
      )}

      <ServiceAssurance />
    </div>
  );
}
