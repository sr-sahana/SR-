import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, Share2, Star } from 'lucide-react';
import { storefrontService } from '../../services/storefrontService';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { recordRecentlyViewed } from '../../lib/recentlyViewed';
import { formatDate } from '../../lib/formatters';
import { ProductGallery } from '../../components/storefront/ProductGallery';
import { VariantSelector } from '../../components/storefront/VariantSelector';
import { SizeGuideModal } from '../../components/storefront/SizeGuideModal';
import { EditorialButton, PriceDisplay, ServiceAssurance } from '../../components/storefront/EditorialPrimitives';
import { ProductCard } from '../../components/storefront/ProductCard';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedColourId, setSelectedColourId] = useState(null);
  const [selectedSizeId, setSelectedSizeId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    storefrontService
      .getProductBySlug(slug)
      .then((res) => {
        if (!mounted) return;
        setData(res);
        if (res?.product) {
          recordRecentlyViewed(res.product.id);
          const firstInStock =
            res.product.variants.find((v) => v.stock_quantity > 0) || res.product.variants[0];
          setSelectedColourId(firstInStock?.colour?.id || null);
          setSelectedSizeId(firstInStock?.size?.id || null);
          setQuantity(1);
        }
      })
      .catch(() => {
        if (mounted) setData(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6 aspect-[3/4] rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />
        <div className="lg:col-span-6 space-y-4">
          <div className="h-10 w-2/3 rounded-xl bg-ed-surface animate-pulse" />
          <div className="h-6 w-1/3 rounded-xl bg-ed-surface animate-pulse" />
          <div className="h-40 rounded-2xl bg-ed-surface animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data?.product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ed-primary">Garment Not Found</h1>
        <p className="text-sm text-ed-muted">This item may have been archived or is no longer available.</p>
        <EditorialButton variant="primary" onClick={() => navigate('/shop')}>
          Return to Catalogue
        </EditorialButton>
      </div>
    );
  }

  const { product, reviews, relatedProducts } = data;
  const activeVariant = product.variants.find(
    (v) =>
      (!selectedColourId || v.colour?.id === selectedColourId) &&
      (!selectedSizeId || v.size?.id === selectedSizeId)
  );

  const unitPrice = activeVariant?.price_override ?? product.effectivePrice;
  const mrpPrice = activeVariant?.mrp_override ?? product.mrp_price;
  const stock = activeVariant?.stock_quantity ?? 0;
  const saved = isSaved(product.id);

  const handlePurchase = async (buyNow = false) => {
    if (!activeVariant) {
      toast.error('Please select both colour and size.');
      return;
    }
    if (stock <= 0) {
      toast.error('Selected size is currently out of stock.');
      return;
    }
    setAdding(true);
    try {
      await addItem(activeVariant.id, quantity, !buyNow);
      if (buyNow) navigate('/checkout');
      else toast.success(`Added ${product.name} to your bag.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Product link copied.');
      }
    } catch {
      // ignore
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!reviewComment.trim()) {
      toast.error('Please write a review comment.');
      return;
    }
    setSubmittingReview(true);
    try {
      await storefrontService.submitProductReview({
        productId: product.id,
        userId: user.id,
        rating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      toast.success('Thank you! Your review has been submitted for moderation.');
      setReviewTitle('');
      setReviewComment('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12 space-y-16 pb-24 lg:pb-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-ed-muted flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-ed-accent-light">Home</Link>
        <span>/</span>
        <Link to={`/${product.department === 'unisex' ? 'shop' : product.department}`} className="capitalize hover:text-ed-accent-light">
          {product.department}
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-ed-accent-light">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-ed-secondary truncate">{product.name}</span>
      </nav>

      {/* Main Product Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} activeColourId={selectedColourId} />
        </div>

        <div className="lg:col-span-6 rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-6 shadow-ed">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {product.is_new_arrival && (
                  <span className="px-2.5 py-0.5 rounded-full bg-ed-surface-raised border border-ed-border-strong text-[11px] uppercase tracking-[0.16em] text-ed-accent-light">
                    New Arrival
                  </span>
                )}
                <span className="text-xs uppercase tracking-[0.18em] text-ed-muted">
                  {product.brand_line?.name || 'SR Clothing'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                    saved
                      ? 'bg-ed-accent text-ed-canvas border-ed-accent-light'
                      : 'bg-ed-surface-raised text-ed-secondary border-ed-border hover:text-ed-primary'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  className="w-10 h-10 rounded-full border bg-ed-surface-raised text-ed-secondary border-ed-border hover:text-ed-primary flex items-center justify-center"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl text-ed-primary leading-tight">{product.name}</h1>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <PriceDisplay sellingPrice={unitPrice} mrpPrice={mrpPrice} size="lg" />
              {avgRating && (
                <div className="inline-flex items-center gap-1.5 text-xs text-ed-secondary">
                  <Star className="w-4 h-4 fill-ed-accent text-ed-accent" aria-hidden="true" />
                  <span className="font-medium text-ed-primary tabular-nums">{avgRating}</span>
                  <span className="text-ed-muted">({reviews.length} reviews)</span>
                </div>
              )}
            </div>

            <p className="text-sm text-ed-secondary leading-relaxed">{product.description}</p>
          </div>

          <VariantSelector
            variants={product.variants}
            selectedColourId={selectedColourId}
            selectedSizeId={selectedSizeId}
            onSelectColour={setSelectedColourId}
            onSelectSize={setSelectedSizeId}
            onOpenSizeGuide={() => setSizeGuideOpen(true)}
          />

          {/* Availability + Quantity */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-ed-border/70">
            <div className="text-xs">
              {activeVariant ? (
                stock > activeVariant.low_stock_threshold ? (
                  <span className="text-ed-success font-medium">In Stock — Ready to dispatch</span>
                ) : stock > 0 ? (
                  <span className="text-ed-warning font-medium">Low Stock — Only {stock} left</span>
                ) : (
                  <span className="text-ed-error font-medium">Out of Stock for this size & colour</span>
                )
              ) : (
                <span className="text-ed-muted">Select a size and colour</span>
              )}
              {activeVariant?.sku && (
                <span className="block text-ed-muted mt-0.5 tabular-nums">SKU: {activeVariant.sku}</span>
              )}
            </div>

            {stock > 0 && (
              <div className="inline-flex items-center rounded-xl border border-ed-border bg-ed-surface-raised">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center text-ed-secondary hover:text-ed-primary"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-medium tabular-nums text-ed-primary">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center text-ed-secondary hover:text-ed-primary"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <EditorialButton
              variant="primary"
              size="lg"
              loading={adding}
              disabled={!activeVariant || stock <= 0}
              onClick={() => handlePurchase(false)}
            >
              ADD TO BAG
            </EditorialButton>
            <EditorialButton
              variant="secondary"
              size="lg"
              disabled={!activeVariant || stock <= 0}
              onClick={() => handlePurchase(true)}
            >
              BUY NOW
            </EditorialButton>
          </div>

          {/* Garment Specifications */}
          <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-ed-border/70 text-xs">
            {product.fabric && (
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <dt className="text-ed-muted uppercase tracking-wider">Fabric</dt>
                <dd className="text-ed-primary mt-1 font-medium">{product.fabric}</dd>
              </div>
            )}
            {product.fit && (
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <dt className="text-ed-muted uppercase tracking-wider">Fit</dt>
                <dd className="text-ed-primary mt-1 font-medium">{product.fit}</dd>
              </div>
            )}
            {product.pattern && (
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <dt className="text-ed-muted uppercase tracking-wider">Pattern</dt>
                <dd className="text-ed-primary mt-1 font-medium">{product.pattern}</dd>
              </div>
            )}
            {product.care_instructions && (
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border col-span-2">
                <dt className="text-ed-muted uppercase tracking-wider">Care Instructions</dt>
                <dd className="text-ed-secondary mt-1 leading-relaxed">{product.care_instructions}</dd>
              </div>
            )}
          </dl>

          <ServiceAssurance compact />
        </div>
      </section>

      {/* Genuine Reviews Section */}
      <section className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-ed-border pb-4">
          <div>
            <h2 className="font-serif text-2xl text-ed-primary">Client Reviews</h2>
            <p className="text-xs text-ed-muted mt-0.5">
              {reviews.length ? `${reviews.length} approved reviews` : 'No approved reviews yet for this garment.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-ed-muted py-4">Be the first client to share feedback on this piece.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-4 rounded-2xl bg-ed-surface-raised border border-ed-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ed-primary">{rev.user?.full_name || 'SR Client'}</span>
                      {rev.is_verified_purchase && (
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-ed-accent/15 text-ed-accent-light border border-ed-border-strong">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-ed-muted">{formatDate(rev.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-1" aria-label={`Rated ${rev.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${n <= rev.rating ? 'fill-ed-accent text-ed-accent' : 'text-ed-border'}`}
                      />
                    ))}
                  </div>
                  {rev.title && <p className="text-sm font-medium text-ed-primary">{rev.title}</p>}
                  <p className="text-xs text-ed-secondary leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="lg:col-span-5 p-5 rounded-2xl bg-ed-canvas-soft border border-ed-border space-y-4 h-fit">
            <h3 className="font-serif text-lg text-ed-primary">Write a Review</h3>
            <div>
              <label htmlFor="rev-rating" className="block text-xs text-ed-muted mb-1">Rating</label>
              <select
                id="rev-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-ed-surface border border-ed-border text-sm text-ed-primary"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rev-title" className="block text-xs text-ed-muted mb-1">Title (optional)</label>
              <input
                id="rev-title"
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summary of fit or fabric"
                className="w-full min-h-[44px] px-3 rounded-xl bg-ed-surface border border-ed-border text-sm text-ed-primary"
              />
            </div>
            <div>
              <label htmlFor="rev-comment" className="block text-xs text-ed-muted mb-1">Your Review</label>
              <textarea
                id="rev-comment"
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your thoughts on silhouette, comfort, and sizing..."
                className="w-full p-3 rounded-xl bg-ed-surface border border-ed-border text-sm text-ed-primary"
              />
            </div>
            <EditorialButton type="submit" variant="outlineGold" loading={submittingReview} className="w-full">
              {user ? 'Submit Review' : 'Sign In to Review'}
            </EditorialButton>
          </form>
        </div>
      </section>

      {/* Related Products ("You May Also Like") */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-serif text-2xl sm:text-3xl text-ed-primary">You May Also Like</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Purchase Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-ed-surface/95 backdrop-blur-md border-t border-ed-border px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-ed-muted truncate max-w-[150px]">{product.name}</p>
          <PriceDisplay sellingPrice={unitPrice} size="sm" />
        </div>
        <EditorialButton
          variant="primary"
          size="md"
          loading={adding}
          disabled={!activeVariant || stock <= 0}
          onClick={() => handlePurchase(false)}
          className="px-6"
        >
          {stock > 0 ? 'Add to Bag' : 'Out of Stock'}
        </EditorialButton>
      </div>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        department={product.department}
        notes={product.size_chart_notes}
      />
    </div>
  );
}
