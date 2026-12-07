import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { calculateDiscountPercent } from '../../lib/formatters';
import { useWishlist } from '../../context/WishlistContext';
import { PriceDisplay } from './EditorialPrimitives';

export function ProductCard({ product }) {
  const { isSaved, toggleWishlist } = useWishlist();
  const saved = isSaved(product.id);

  const primaryImage = product.primaryImage;
  const secondaryImage = product.images?.[1]?.image_url;
  const discount = calculateDiscountPercent(product.mrp_price, product.effectivePrice);

  const uniqueColours = [];
  const seenColourIds = new Set();
  for (const v of product.variants || []) {
    if (v.colour && !seenColourIds.has(v.colour.id)) {
      seenColourIds.add(v.colour.id);
      uniqueColours.push(v.colour);
    }
  }

  let badge = null;
  if (product.totalStock <= 0) {
    badge = { label: 'Out of Stock', cls: 'bg-ed-surface-raised/90 text-ed-muted border-ed-border' };
  } else if (discount > 0) {
    badge = { label: `-${discount}%`, cls: 'bg-ed-accent text-ed-canvas border-ed-accent-light' };
  } else if (product.is_new_arrival) {
    badge = { label: 'New In', cls: 'bg-ed-canvas/85 text-ed-accent-light border-ed-border-strong' };
  }

  return (
    <article className="group relative flex flex-col rounded-2xl bg-ed-surface border border-ed-border hover:border-ed-border-strong shadow-ed-soft transition-all duration-200 overflow-hidden">
      <div className="relative aspect-[3/4] bg-ed-canvas-soft overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          {primaryImage ? (
            <>
              <img
                src={primaryImage}
                alt={product.images?.[0]?.alt_text || product.name}
                loading="lazy"
                className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                  secondaryImage ? 'group-hover:opacity-0' : ''
                }`}
              />
              {secondaryImage && (
                <img
                  src={secondaryImage}
                  alt={product.images?.[1]?.alt_text || `${product.name} alternate view`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-ed-muted px-4 text-center">
              <ShoppingBag className="w-8 h-8 mb-2 opacity-40" aria-hidden="true" />
              <span className="text-xs uppercase tracking-widest">SR Clothing</span>
            </div>
          )}
        </Link>

        {badge && (
          <span
            className={`absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border backdrop-blur-sm ${badge.cls}`}
          >
            {badge.label}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center border backdrop-blur-sm transition-colors ${
            saved
              ? 'bg-ed-accent text-ed-canvas border-ed-accent-light'
              : 'bg-ed-canvas/75 text-ed-primary border-ed-border hover:border-ed-accent-light'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-4 gap-2">
        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-ed-muted">
          <span className="truncate">{product.brand_line?.name || product.department}</span>
          {product.category?.name && <span className="truncate">{product.category.name}</span>}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-base sm:text-lg text-ed-primary hover:text-ed-accent-light transition-colors line-clamp-2 leading-snug"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-1 flex items-center justify-between gap-2">
          <PriceDisplay sellingPrice={product.effectivePrice} mrpPrice={product.mrp_price} size="sm" />
        </div>

        {uniqueColours.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1" aria-label="Available colours">
            {uniqueColours.slice(0, 5).map((col) => (
              <span
                key={col.id}
                title={col.name}
                className="w-3.5 h-3.5 rounded-full border border-ed-border-strong"
                style={{ backgroundColor: col.hex_code }}
              />
            ))}
            {uniqueColours.length > 5 && (
              <span className="text-[11px] text-ed-muted">+{uniqueColours.length - 5}</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
