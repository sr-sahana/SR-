import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { storefrontService } from '../../services/storefrontService';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { ProductCard } from '../../components/storefront/ProductCard';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

const PAGE_SIZE = 12;

export function ShopPage({ defaultDepartment = null, defaultMode = null }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, brandLines } = useStoreSettings();

  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const department = defaultDepartment || searchParams.get('department') || '';
  const categorySlug = searchParams.get('category') || '';
  const brandLineSlug = searchParams.get('line') || '';
  const searchQuery = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || (defaultMode === 'featured' ? 'featured' : 'newest');
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColours, setSelectedColours] = useState([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    storefrontService
      .listActiveProducts({
        department: department || undefined,
        newArrival: defaultMode === 'new_arrivals' ? true : undefined,
      })
      .then((list) => {
        if (mounted) {
          setAllProducts(list || []);
          setPage(1);
        }
      })
      .catch(() => {
        if (mounted) setAllProducts([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [department, defaultMode]);

  // Derive available filter options from real catalogue products only
  const availableOptions = useMemo(() => {
    const sizeSet = new Set();
    const colourMap = new Map();
    const catSlugs = new Set();
    const lineSlugs = new Set();

    for (const p of allProducts) {
      if (p.category?.slug) catSlugs.add(p.category.slug);
      if (p.brand_line?.slug) lineSlugs.add(p.brand_line.slug);
      for (const v of p.variants || []) {
        if (v.size?.code && v.stock_quantity > 0) sizeSet.add(v.size.code);
        if (v.colour?.name) colourMap.set(v.colour.name, v.colour);
      }
    }

    return {
      sizes: Array.from(sizeSet),
      colours: Array.from(colourMap.values()),
      categories: categories.filter((c) => catSlugs.has(c.slug)),
      brandLines: brandLines.filter((l) => lineSlugs.has(l.slug)),
    };
  }, [allProducts, categories, brandLines]);

  const filteredProducts = useMemo(() => {
    let list = [...allProducts];

    if (categorySlug) list = list.filter((p) => p.category?.slug === categorySlug);
    if (brandLineSlug) list = list.filter((p) => p.brand_line?.slug === brandLineSlug);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.fabric || '').toLowerCase().includes(q) ||
          (p.category?.name || '').toLowerCase().includes(q)
      );
    }
    if (selectedSizes.length) {
      list = list.filter((p) =>
        p.variants.some((v) => selectedSizes.includes(v.size?.code) && v.stock_quantity > 0)
      );
    }
    if (selectedColours.length) {
      list = list.filter((p) =>
        p.variants.some((v) => selectedColours.includes(v.colour?.name))
      );
    }
    if (inStockOnly) list = list.filter((p) => p.totalStock > 0);
    if (minPrice !== '') list = list.filter((p) => p.effectivePrice >= Number(minPrice));
    if (maxPrice !== '') list = list.filter((p) => p.effectivePrice <= Number(maxPrice));

    if (sort === 'price_asc') list.sort((a, b) => a.effectivePrice - b.effectivePrice);
    else if (sort === 'price_desc') list.sort((a, b) => b.effectivePrice - a.effectivePrice);
    else if (sort === 'featured') list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));

    return list;
  }, [allProducts, categorySlug, brandLineSlug, searchQuery, selectedSizes, selectedColours, inStockOnly, minPrice, maxPrice, sort]);

  const visibleProducts = filteredProducts.slice(0, page * PAGE_SIZE);
  const hasMore = visibleProducts.length < filteredProducts.length;

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
    setPage(1);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setSelectedSizes([]);
    setSelectedColours([]);
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setPage(1);
  };

  const pageTitle =
    defaultMode === 'new_arrivals'
      ? 'New Arrivals'
      : defaultMode === 'collections'
      ? 'Curated Collections'
      : department
      ? `${department.charAt(0).toUpperCase() + department.slice(1)} Collection`
      : 'All Apparel';

  const hasActiveFilters = Boolean(
    categorySlug || brandLineSlug || searchQuery || selectedSizes.length || selectedColours.length || minPrice || maxPrice || inStockOnly
  );

  const FilterContent = (
    <div className="space-y-6 text-sm">
      {!defaultDepartment && (
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted mb-2.5">Department</p>
          <div className="flex flex-wrap gap-2">
            {['', 'men', 'women', 'kids'].map((dep) => {
              const active = department === dep;
              return (
                <button
                  key={dep || 'all'}
                  type="button"
                  onClick={() => updateParam('department', dep)}
                  className={`px-3 py-1.5 rounded-xl text-xs border transition-colors ${
                    active
                      ? 'bg-ed-accent text-ed-canvas border-ed-accent-light font-semibold'
                      : 'bg-ed-surface-raised border-ed-border text-ed-secondary hover:text-ed-primary'
                  }`}
                >
                  {dep ? dep.charAt(0).toUpperCase() + dep.slice(1) : 'All'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {availableOptions.categories.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted mb-2.5">Category</p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => updateParam('category', '')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                !categorySlug ? 'bg-ed-surface-raised text-ed-accent-light border border-ed-border-strong' : 'text-ed-secondary hover:bg-ed-surface-raised/60'
              }`}
            >
              All Categories
            </button>
            {availableOptions.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                  categorySlug === cat.slug
                    ? 'bg-ed-surface-raised text-ed-accent-light border border-ed-border-strong'
                    : 'text-ed-secondary hover:bg-ed-surface-raised/60'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {availableOptions.brandLines.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted mb-2.5">House Line</p>
          <div className="space-y-1">
            {availableOptions.brandLines.map((line) => (
              <button
                key={line.id}
                type="button"
                onClick={() => updateParam('line', brandLineSlug === line.slug ? '' : line.slug)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                  brandLineSlug === line.slug
                    ? 'bg-ed-surface-raised text-ed-accent-light border border-ed-border-strong'
                    : 'text-ed-secondary hover:bg-ed-surface-raised/60'
                }`}
              >
                {line.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {availableOptions.sizes.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted mb-2.5">Available Sizes</p>
          <div className="flex flex-wrap gap-2">
            {availableOptions.sizes.map((code) => {
              const active = selectedSizes.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() =>
                    setSelectedSizes((prev) => (active ? prev.filter((s) => s !== code) : [...prev, code]))
                  }
                  className={`min-w-[44px] min-h-[38px] px-2.5 rounded-xl text-xs border transition-colors ${
                    active
                      ? 'bg-ed-accent text-ed-canvas border-ed-accent-light font-semibold'
                      : 'bg-ed-surface-raised border-ed-border text-ed-secondary hover:text-ed-primary'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {availableOptions.colours.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ed-muted mb-2.5">Colour</p>
          <div className="flex flex-wrap gap-2">
            {availableOptions.colours.map((col) => {
              const active = selectedColours.includes(col.name);
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() =>
                    setSelectedColours((prev) =>
                      active ? prev.filter((c) => c !== col.name) : [...prev, col.name]
                    )
                  }
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border transition-colors ${
                    active
                      ? 'border-ed-accent-light bg-ed-surface-raised text-ed-primary'
                      : 'border-ed-border bg-ed-surface text-ed-secondary'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: col.hex_code }} />
                  {col.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ed-muted mb-2.5">Price Range (INR)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            aria-label="Minimum price"
            className="w-full min-h-[42px] px-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs text-ed-primary placeholder:text-ed-muted"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            aria-label="Maximum price"
            className="w-full min-h-[42px] px-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs text-ed-primary placeholder:text-ed-muted"
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-xs text-ed-secondary cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="rounded border-ed-border bg-ed-surface accent-[#C99A58]"
        />
        <span>In stock only</span>
      </label>

      {hasActiveFilters && (
        <EditorialButton variant="secondary" size="sm" onClick={clearAllFilters} className="w-full">
          Clear All Filters
        </EditorialButton>
      )}
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12 space-y-8">
      {/* Breadcrumbs & Title */}
      <div className="space-y-3 border-b border-ed-border pb-6">
        <nav aria-label="Breadcrumb" className="text-xs text-ed-muted flex items-center gap-2">
          <Link to="/" className="hover:text-ed-accent-light">Home</Link>
          <span>/</span>
          <span className="text-ed-secondary">{pageTitle}</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-ed-primary">{pageTitle}</h1>
            <p className="text-sm text-ed-muted mt-1 tabular-nums">
              {loading ? 'Loading catalogue...' : `${filteredProducts.length} ${filteredProducts.length === 1 ? 'piece' : 'pieces'} available`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-ed-surface border border-ed-border text-xs text-ed-primary"
            >
              <SlidersHorizontal className="w-4 h-4 text-ed-accent-light" />
              Filters
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-ed-muted hidden sm:inline">Sort by</label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="min-h-[44px] px-3.5 rounded-xl bg-ed-surface border border-ed-border text-xs text-ed-primary focus:border-ed-accent-light focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {searchQuery && (
              <button
                type="button"
                onClick={() => updateParam('q', '')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ed-surface-raised border border-ed-border-strong text-xs text-ed-primary"
              >
                Search: &ldquo;{searchQuery}&rdquo; <X className="w-3 h-3" />
              </button>
            )}
            {categorySlug && (
              <button
                type="button"
                onClick={() => updateParam('category', '')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ed-surface-raised border border-ed-border-strong text-xs text-ed-primary"
              >
                Category: {categorySlug} <X className="w-3 h-3" />
              </button>
            )}
            {selectedSizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedSizes((prev) => prev.filter((x) => x !== s))}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ed-surface-raised border border-ed-border-strong text-xs text-ed-primary"
              >
                Size: {s} <X className="w-3 h-3" />
              </button>
            ))}
            {selectedColours.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedColours((prev) => prev.filter((x) => x !== c))}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ed-surface-raised border border-ed-border-strong text-xs text-ed-primary"
              >
                {c} <X className="w-3 h-3" />
              </button>
            ))}
            <button type="button" onClick={clearAllFilters} className="text-xs text-ed-accent-light hover:underline ml-1">
              Clear all
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-2xl bg-ed-surface border border-ed-border p-5">
            {FilterContent}
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-8">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[3/4] rounded-2xl bg-ed-surface border border-ed-border animate-pulse" />
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="rounded-2xl bg-ed-surface border border-ed-border p-12 text-center space-y-4">
              <p className="font-serif text-2xl text-ed-primary">No matching pieces found</p>
              <p className="text-sm text-ed-muted max-w-md mx-auto">
                Try clearing one or more filters or explore another SR Clothing department.
              </p>
              {hasActiveFilters && (
                <EditorialButton variant="outlineGold" onClick={clearAllFilters}>
                  Reset Filters
                </EditorialButton>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {hasMore && (
                <div className="flex justify-center pt-4">
                  <EditorialButton variant="secondary" onClick={() => setPage((p) => p + 1)}>
                    Load More Pieces
                  </EditorialButton>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end" role="dialog" aria-modal="true" aria-label="Filter Products">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-80 max-w-[90vw] bg-ed-surface border-l border-ed-border h-full flex flex-col p-6 z-10 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-ed-border">
              <h2 className="font-serif text-xl text-ed-primary">Refine Selection</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-ed-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterContent}
          </div>
        </div>
      )}
    </div>
  );
}
