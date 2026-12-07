import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Share2, Sparkles } from 'lucide-react';
import { storefrontService } from '../../services/storefrontService';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { EditorialButton, PriceDisplay, ServiceAssurance } from '../../components/storefront/EditorialPrimitives';
import { ProductCard } from '../../components/storefront/ProductCard';
import { VariantSelector } from '../../components/storefront/VariantSelector';
import { SizeGuideModal } from '../../components/storefront/SizeGuideModal';

const DEPARTMENTS = [
  {
    key: 'women',
    label: 'Women',
    subtitle: 'Dresses, tailored outerwear, kurtis & refined silhouettes.',
    to: '/women',
  },
  {
    key: 'men',
    label: 'Men',
    subtitle: 'Structured shirts, everyday essentials & modern tailoring.',
    to: '/men',
  },
  {
    key: 'kids',
    label: 'Kids',
    subtitle: 'Breathable natural fabrics crafted for comfort and movement.',
    to: '/kids',
  },
];

export function HomePage() {
  const { categories, brandLines, siteContent, loading: settingsLoading } = useStoreSettings();
  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [activeRailDept, setActiveRailDept] = useState('women');
  const [selectedColourId, setSelectedColourId] = useState(null);
  const [selectedSizeId, setSelectedSizeId] = useState(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [addingSpotlight, setAddingSpotlight] = useState(false);

  useEffect(() => {
    let mounted = true;
    storefrontService
      .listActiveProducts()
      .then((list) => {
        if (!mounted) return;
        setProducts(list || []);
      })
      .catch(() => {
        if (mounted) setProducts([]);
      })
      .finally(() => {
        if (mounted) setLoadingProducts(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const heroContent = siteContent?.hero_main;
  const storyContent = siteContent?.brand_story;
  const seasonalBanner = Object.values(siteContent || {}).find(
    (row) => row.section_type === 'promo_banner' || row.section_type === 'collection_banner'
  );

  const spotlightProduct =
    products.find((p) => p.is_featured && p.totalStock > 0) ||
    products.find((p) => p.is_new_arrival && p.totalStock > 0) ||
    products[0] ||
    null;

  useEffect(() => {
    if (!spotlightProduct?.variants?.length) {
      setSelectedColourId(null);
      setSelectedSizeId(null);
      return;
    }
    const firstInStock = spotlightProduct.variants.find((v) => v.stock_quantity > 0) || spotlightProduct.variants[0];
    setSelectedColourId(firstInStock.colour?.id || null);
    setSelectedSizeId(firstInStock.size?.id || null);
  }, [spotlightProduct?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeVariant = spotlightProduct?.variants?.find(
    (v) =>
      (!selectedColourId || v.colour?.id === selectedColourId) &&
      (!selectedSizeId || v.size?.id === selectedSizeId)
  );

  const spotlightImage =
    (selectedColourId && spotlightProduct?.images?.find((img) => img.colour_id === selectedColourId)?.image_url) ||
    spotlightProduct?.primaryImage;

  const railSubcategories = categories.filter(
    (c) => c.department === activeRailDept && c.parent_id !== null
  );

  const newArrivals = products.filter((p) => p.is_new_arrival).slice(0, 4);
  const displayNewArrivals = newArrivals.length ? newArrivals : products.slice(0, 4);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);

  const handleSpotlightAction = async (buyNow = false) => {
    if (!activeVariant) {
      toast.error('Please select an available colour and size.');
      return;
    }
    if (activeVariant.stock_quantity <= 0) {
      toast.error('Selected size is currently out of stock.');
      return;
    }
    setAddingSpotlight(true);
    try {
      await addItem(activeVariant.id, 1, !buyNow);
      if (buyNow) {
        navigate('/checkout');
      } else {
        toast.success(`Added ${spotlightProduct.name} to your bag.`);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingSpotlight(false);
    }
  };

  const handleShare = async () => {
    if (!spotlightProduct) return;
    const url = `${window.location.origin}/product/${spotlightProduct.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: spotlightProduct.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Product link copied to clipboard.');
      }
    } catch {
      // ignore share cancel
    }
  };

  return (
    <div className="space-y-16 lg:space-y-20 pb-12">
      {/* Editorial Hero + Side Category Rail (Inspired by ref/DESIGN.md) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 lg:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Desktop Left Category Rail */}
          <aside
            aria-label="Department & Category Quick Rail"
            className="hidden lg:flex lg:col-span-3 flex-col justify-between rounded-[24px] bg-ed-surface border border-ed-border p-5 shadow-ed"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-ed-border pb-4">
                <div>
                  <p className="font-serif text-lg text-ed-primary tracking-wide">SR CLOTHING</p>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-ed-muted">Departments</p>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-ed-surface-raised border border-ed-border-strong text-ed-accent-light">
                  Curated
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-ed-canvas-soft border border-ed-border">
                {DEPARTMENTS.map((dept) => {
                  const active = activeRailDept === dept.key;
                  return (
                    <button
                      key={dept.key}
                      type="button"
                      onClick={() => setActiveRailDept(dept.key)}
                      aria-pressed={active}
                      className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                        active
                          ? 'bg-ed-surface-raised text-ed-accent-light border border-ed-border-strong'
                          : 'text-ed-secondary hover:text-ed-primary'
                      }`}
                    >
                      {dept.label}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <Link
                  to={`/${activeRailDept}`}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-ed-border-strong bg-ed-surface-raised text-sm text-ed-primary hover:border-ed-accent-light transition-colors"
                >
                  <span className="capitalize font-medium">All {activeRailDept}</span>
                  <ArrowRight className="w-4 h-4 text-ed-accent-light" />
                </Link>

                {railSubcategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?department=${activeRailDept}&category=${cat.slug}`}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-transparent hover:border-ed-border hover:bg-ed-surface-raised/60 text-sm text-ed-secondary hover:text-ed-primary transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {cat.image_url ? (
                        <img src={cat.image_url} alt="" className="w-6 h-6 rounded-full object-cover border border-ed-border" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-ed-accent/60 shrink-0" />
                      )}
                      <span className="truncate">{cat.name}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-ed-muted shrink-0" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Bottom Seasonal Campaign Tile */}
            <Link
              to={seasonalBanner?.cta_link || '/new-arrivals'}
              className="mt-6 block rounded-2xl p-4 bg-ed-canvas-soft border border-ed-border-strong/60 hover:border-ed-accent-light transition-colors group"
            >
              <p className="text-[11px] uppercase tracking-[0.18em] text-ed-accent-light flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Seasonal Edit
              </p>
              <p className="font-serif text-lg text-ed-primary mt-1 group-hover:text-ed-accent-light transition-colors">
                {seasonalBanner?.title || 'New Arrivals & Tailored Layers'}
              </p>
              <p className="text-xs text-ed-muted mt-1 flex items-center gap-1">
                {seasonalBanner?.cta_label || 'Explore collection'}
                <ArrowRight className="w-3.5 h-3.5" />
              </p>
            </Link>
          </aside>

          {/* Main Featured Hero / Spotlight Panel */}
          <div className="lg:col-span-9 rounded-[24px] bg-ed-surface border border-ed-border shadow-ed overflow-hidden ed-raised-panel">
            {spotlightProduct ? (
              <div className="grid grid-cols-1 md:grid-cols-12 h-full">
                <div className="md:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 order-2 md:order-1">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] uppercase tracking-[0.18em] bg-ed-surface-raised border border-ed-border-strong text-ed-accent-light">
                        {spotlightProduct.is_new_arrival ? 'New Arrival' : 'Featured Piece'}
                      </span>
                      <span className="text-xs uppercase tracking-[0.16em] text-ed-muted">
                        {spotlightProduct.brand_line?.name || spotlightProduct.department}
                      </span>
                    </div>

                    <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] leading-[1.12] text-ed-primary">
                      {spotlightProduct.name}
                    </h1>

                    <p className="text-sm text-ed-secondary leading-relaxed line-clamp-3">
                      {spotlightProduct.description ||
                        'Refined SR Clothing silhouette crafted with breathable fabrics and composed editorial proportions.'}
                    </p>

                    <PriceDisplay
                      sellingPrice={activeVariant?.price_override ?? spotlightProduct.effectivePrice}
                      mrpPrice={activeVariant?.mrp_override ?? spotlightProduct.mrp_price}
                      size="lg"
                    />

                    <VariantSelector
                      variants={spotlightProduct.variants}
                      selectedColourId={selectedColourId}
                      selectedSizeId={selectedSizeId}
                      onSelectColour={setSelectedColourId}
                      onSelectSize={setSelectedSizeId}
                      onOpenSizeGuide={() => setSizeGuideOpen(true)}
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <EditorialButton
                        variant="primary"
                        size="lg"
                        loading={addingSpotlight}
                        disabled={!activeVariant || activeVariant.stock_quantity <= 0}
                        onClick={() => handleSpotlightAction(false)}
                      >
                        ADD TO BAG
                      </EditorialButton>
                      <EditorialButton
                        variant="secondary"
                        size="lg"
                        disabled={!activeVariant || activeVariant.stock_quantity <= 0}
                        onClick={() => handleSpotlightAction(true)}
                      >
                        BUY NOW
                      </EditorialButton>
                    </div>
                    <div className="flex items-center justify-between text-xs text-ed-muted pt-1">
                      <Link
                        to={`/product/${spotlightProduct.slug}`}
                        className="text-ed-accent-light hover:underline inline-flex items-center gap-1"
                      >
                        View full garment details <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <span>
                        {activeVariant
                          ? activeVariant.stock_quantity > 0
                            ? `${activeVariant.stock_quantity} available in selected size`
                            : 'Out of stock in selected size'
                          : 'Select variant'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-6 relative bg-ed-canvas-soft min-h-[340px] md:min-h-[540px] order-1 md:order-2">
                  <Link to={`/product/${spotlightProduct.slug}`} className="block w-full h-full">
                    {spotlightImage ? (
                      <img
                        src={spotlightImage}
                        alt={spotlightProduct.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-ed-muted text-xs uppercase tracking-[0.2em]">
                        SR Clothing Atelier
                      </div>
                    )}
                  </Link>
                  <div className="absolute top-4 right-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => toggleWishlist(spotlightProduct.id, spotlightProduct.name)}
                      aria-label="Toggle wishlist"
                      className={`w-10 h-10 rounded-full flex items-center justify-center border backdrop-blur-sm transition-colors ${
                        isSaved(spotlightProduct.id)
                          ? 'bg-ed-accent text-ed-canvas border-ed-accent-light'
                          : 'bg-ed-canvas/75 text-ed-primary border-ed-border hover:border-ed-accent-light'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isSaved(spotlightProduct.id) ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      aria-label="Share product"
                      className="w-10 h-10 rounded-full flex items-center justify-center bg-ed-canvas/75 text-ed-primary border border-ed-border hover:border-ed-accent-light backdrop-blur-sm transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Editorial Hero Campaign when catalogue has no active products yet */
              <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
                <div className="md:col-span-7 p-8 sm:p-12 flex flex-col justify-center gap-6">
                  <span className="inline-flex w-fit items-center px-3 py-1 rounded-full text-[11px] uppercase tracking-[0.2em] bg-ed-surface-raised border border-ed-border-strong text-ed-accent-light">
                    SR Clothing — Editorial Collection
                  </span>
                  <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] leading-[1.08] text-ed-primary">
                    {heroContent?.title || 'STYLE THAT DEFINES YOU.'}
                  </h1>
                  <p className="text-base text-ed-secondary max-w-xl leading-relaxed">
                    {heroContent?.subtitle ||
                      'Discover timeless fashion, modern essentials and refined everyday clothing across Men, Women, and Kids.'}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <EditorialButton variant="primary" size="lg" onClick={() => navigate(heroContent?.cta_link || '/shop')}>
                      {heroContent?.cta_label || 'Explore Collection'}
                      <ArrowRight className="w-4 h-4" />
                    </EditorialButton>
                    <EditorialButton variant="secondary" size="lg" onClick={() => navigate('/about')}>
                      Our Craftsmanship
                    </EditorialButton>
                  </div>
                </div>
                <div className="md:col-span-5 bg-ed-canvas-soft border-t md:border-t-0 md:border-l border-ed-border flex items-center justify-center p-10">
                  {heroContent?.image_url ? (
                    <img src={heroContent.image_url} alt="SR Clothing Campaign" className="w-full h-full object-cover rounded-2xl" />
                  ) : (
                    <div className="text-center space-y-4">
                      <div className="w-28 h-28 mx-auto rounded-full bg-[#F4F0E9] p-4 border border-ed-border-strong shadow-ed">
                        <img src="/sr-logo.png" alt="SR Clothing Monogram" className="w-full h-full object-contain" />
                      </div>
                      <p className="font-serif text-xl text-ed-primary">Style beyond seasons.</p>
                      <p className="text-xs text-ed-muted max-w-xs mx-auto">
                        {loadingProducts || settingsLoading
                          ? 'Loading live catalogue...'
                          : 'Add active garments in the Admin Portal to populate the editorial showcase.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Service Assurance Row */}
        <div className="mt-6">
          <ServiceAssurance />
        </div>
      </section>

      {/* Shop by Department: Men, Women, Kids */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Curated Departments</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-ed-primary mt-1">Shop by Department</h2>
          </div>
          <Link to="/shop" className="text-sm text-ed-secondary hover:text-ed-accent-light inline-flex items-center gap-1.5">
            View Full Catalogue <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {DEPARTMENTS.map((dept) => {
            const deptCat = categories.find((c) => c.slug === dept.key);
            return (
              <Link
                key={dept.key}
                to={dept.to}
                className="group relative rounded-2xl bg-ed-surface border border-ed-border hover:border-ed-border-strong p-6 sm:p-7 flex flex-col justify-between min-h-[210px] overflow-hidden transition-all shadow-ed-soft"
              >
                {deptCat?.image_url && (
                  <img
                    src={deptCat.image_url}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover opacity-25 group-hover:opacity-35 group-hover:scale-105 transition-all duration-300"
                  />
                )}
                <div className="relative z-10 space-y-2">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-ed-accent-light">Department</span>
                  <h3 className="font-serif text-2xl sm:text-3xl text-ed-primary">{dept.label}</h3>
                  <p className="text-sm text-ed-secondary max-w-xs">{deptCat?.description || dept.subtitle}</p>
                </div>
                <div className="relative z-10 pt-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ed-primary group-hover:text-ed-accent-light">
                  Explore {dept.label} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* New Arrivals Grid */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Latest Releases</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-ed-primary mt-1">New Arrivals</h2>
          </div>
          <Link to="/new-arrivals" className="text-sm text-ed-secondary hover:text-ed-accent-light inline-flex items-center gap-1.5">
            See All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="aspect-[3/4] rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />
            ))}
          </div>
        ) : displayNewArrivals.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayNewArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-ed-surface border border-ed-border p-10 text-center space-y-3">
            <p className="font-serif text-xl text-ed-primary">Catalogue Ready for Garments</p>
            <p className="text-sm text-ed-muted max-w-md mx-auto">
              Publish active apparel items in the Admin Portal to display New Arrivals here.
            </p>
          </div>
        )}
      </section>

      {/* Warm Ivory Editorial Contrast Section (per ref/DESIGN.md Section 1.2) */}
      <section className="bg-[#F4F0E9] text-[#171717] py-14 sm:py-18 border-y border-ed-border">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs uppercase tracking-[0.22em] text-[#956B36] font-semibold">
              House Philosophy
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl leading-tight text-[#171717]">
              {storyContent?.title || 'Modern Tailoring & Quiet Luxury'}
            </h2>
            <p className="text-base text-[#403B35] max-w-2xl leading-relaxed">
              {storyContent?.subtitle ||
                'Designed with breathable fabrics, tailored fits, and enduring silhouettes for Men, Women, and Kids.'}
            </p>
            <div className="pt-2">
              <Link
                to={storyContent?.cta_link || '/about'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#171717] text-[#F4F0E9] text-sm font-medium hover:bg-[#2A2826] transition-colors"
              >
                {storyContent?.cta_label || 'Read Our Story'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(brandLines.length ? brandLines.slice(0, 2) : [
              { id: 'sig', name: 'SR Signature', slug: 'sr-signature', description: 'Elevated tailoring and luxury modern silhouettes.' },
              { id: 'ess', name: 'SR Essentials', slug: 'sr-essentials', description: 'Refined everyday wardrobe foundations.' },
            ]).map((line) => (
              <Link
                key={line.id}
                to={`/shop?line=${line.slug}`}
                className="rounded-2xl bg-white border border-[#E5DFD5] p-6 hover:border-[#956B36] transition-colors shadow-sm"
              >
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#956B36] font-semibold">House Line</p>
                <h3 className="font-serif text-xl text-[#171717] mt-1">{line.name}</h3>
                <p className="text-xs text-[#66635E] mt-2 leading-relaxed">{line.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Best Sellers (shown when tagged products exist) */}
      {bestSellers.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Client Favourites</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-ed-primary mt-1">Best Sellers</h2>
            </div>
            <Link to="/collections" className="text-sm text-ed-secondary hover:text-ed-accent-light inline-flex items-center gap-1.5">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        department={spotlightProduct?.department}
        notes={spotlightProduct?.size_chart_notes}
      />
    </div>
  );
}
