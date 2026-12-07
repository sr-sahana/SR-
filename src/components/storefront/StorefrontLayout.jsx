import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ArrowRight,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useToast } from '../../context/ToastContext';
import { storefrontService } from '../../services/storefrontService';
import { formatINR } from '../../lib/formatters';
import { BrandMark, EditorialButton } from './EditorialPrimitives';

const NAV_LINKS = [
  { to: '/men', label: 'Men' },
  { to: '/women', label: 'Women' },
  { to: '/kids', label: 'Kids' },
  { to: '/new-arrivals', label: 'New Arrivals' },
  { to: '/collections', label: 'Collections' },
];

export function StorefrontLayout() {
  const { user } = useAuth();
  const { items, itemCount, subtotal, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { siteContent, businessSettings } = useStoreSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const announcement = siteContent?.announcement_bar;
  const storeProfile = businessSettings?.store_profile || {};
  const socialLinks = businessSettings?.social_links || {};

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setSearchOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setDrawerOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await storefrontService.listActiveProducts({ search: trimmed });
        if (!cancelled) setSearchResults(res.slice(0, 6));
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) {
      toast.error('Please enter your email address.');
      return;
    }
    if (!newsletterConsent) {
      toast.error('Please confirm you agree to receive editorial updates.');
      return;
    }
    toast.success('Thank you — your newsletter preference has been recorded for future dispatches.');
    setNewsletterEmail('');
    setNewsletterConsent(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-ed-canvas text-ed-primary ed-atmosphere selection:bg-ed-accent selection:text-ed-canvas">
      {/* Announcement Strip */}
      {announcement && !announcementDismissed && (
        <div className="bg-ed-surface border-b border-ed-border px-4 py-2 text-xs text-ed-secondary flex items-center justify-center gap-3 relative">
          <p className="text-center truncate">
            <span className="text-ed-accent-light font-medium">{announcement.title}</span>
            {announcement.subtitle && <span className="hidden sm:inline text-ed-muted"> — {announcement.subtitle}</span>}
            {announcement.cta_link && announcement.cta_label && (
              <Link to={announcement.cta_link} className="ml-2 underline text-ed-primary hover:text-ed-accent-light">
                {announcement.cta_label}
              </Link>
            )}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-ed-muted hover:text-ed-primary p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Calm Editorial Header */}
      <header className="sticky top-0 z-40 bg-ed-canvas/90 backdrop-blur-md border-b border-ed-border/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-11 h-11 rounded-xl flex items-center justify-center text-ed-primary hover:bg-ed-surface"
            >
              <Menu className="w-5 h-5" />
            </button>
            <BrandMark />
          </div>

          <nav aria-label="Primary departments" className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `text-sm tracking-wide transition-colors py-1 border-b-2 ${
                    isActive
                      ? 'text-ed-accent-light border-ed-accent-light font-medium'
                      : 'text-ed-secondary border-transparent hover:text-ed-primary'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalogue"
              className="w-11 h-11 rounded-xl flex items-center justify-center text-ed-secondary hover:text-ed-primary hover:bg-ed-surface transition-colors"
            >
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <Link
              to={user ? '/account/wishlist' : '/login'}
              aria-label={`Wishlist (${wishlistCount} saved)`}
              className="relative w-11 h-11 rounded-xl flex items-center justify-center text-ed-secondary hover:text-ed-primary hover:bg-ed-surface transition-colors"
            >
              <Heart className="w-5 h-5" strokeWidth={1.75} />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-ed-surface-raised border border-ed-border-strong text-[10px] font-semibold text-ed-accent-light flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'Customer account' : 'Sign in'}
              className="w-11 h-11 rounded-xl flex items-center justify-center text-ed-secondary hover:text-ed-primary hover:bg-ed-surface transition-colors"
            >
              <User className="w-5 h-5" strokeWidth={1.75} />
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Shopping bag (${itemCount} items)`}
              className="relative w-11 h-11 rounded-xl flex items-center justify-center text-ed-primary bg-ed-surface border border-ed-border hover:border-ed-border-strong transition-colors"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-ed-accent text-ed-canvas text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Editorial Footer */}
      <footer className="bg-ed-canvas-soft border-t border-ed-border mt-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <BrandMark />
            <p className="text-sm text-ed-secondary leading-relaxed max-w-sm">
              {storeProfile.tagline || 'Style beyond seasons.'} Single-brand fashion house crafted for Men, Women, and Kids
              {storeProfile.location ? ` from ${storeProfile.location}` : ''}.
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-ed-muted">
              {socialLinks.instagram && (
                <a href={socialLinks.instagram} target="_blank" rel="noreferrer" className="hover:text-ed-accent-light underline">
                  Instagram
                </a>
              )}
              {socialLinks.facebook && (
                <a href={socialLinks.facebook} target="_blank" rel="noreferrer" className="hover:text-ed-accent-light underline">
                  Facebook
                </a>
              )}
              {socialLinks.youtube && (
                <a href={socialLinks.youtube} target="_blank" rel="noreferrer" className="hover:text-ed-accent-light underline">
                  YouTube
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.18em] text-ed-muted font-sans font-semibold">Departments</h3>
            <ul className="space-y-2 text-sm text-ed-secondary">
              <li><Link to="/men" className="hover:text-ed-accent-light">Men</Link></li>
              <li><Link to="/women" className="hover:text-ed-accent-light">Women</Link></li>
              <li><Link to="/kids" className="hover:text-ed-accent-light">Kids</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-ed-accent-light">New Arrivals</Link></li>
              <li><Link to="/collections" className="hover:text-ed-accent-light">Collections</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.18em] text-ed-muted font-sans font-semibold">Client Care</h3>
            <ul className="space-y-2 text-sm text-ed-secondary">
              <li><Link to="/about" className="hover:text-ed-accent-light">About SR Clothing</Link></li>
              <li><Link to="/contact" className="hover:text-ed-accent-light">Contact & Support</Link></li>
              <li><Link to="/policies/shipping" className="hover:text-ed-accent-light">Shipping Policy</Link></li>
              <li><Link to="/policies/returns" className="hover:text-ed-accent-light">Returns & Exchanges</Link></li>
              <li><Link to="/policies/privacy" className="hover:text-ed-accent-light">Privacy & Terms</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.18em] text-ed-muted font-sans font-semibold">
              Editorial Dispatches
            </h3>
            <p className="text-sm text-ed-secondary">
              Receive seasonal collection previews and atelier announcements.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="space-y-2.5">
              <div className="flex gap-2">
                <label htmlFor="footer-newsletter" className="sr-only">Email address</label>
                <input
                  id="footer-newsletter"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-ed-surface border border-ed-border text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none"
                />
                <EditorialButton type="submit" size="md">
                  Join
                </EditorialButton>
              </div>
              <label className="flex items-start gap-2 text-xs text-ed-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={(e) => setNewsletterConsent(e.target.checked)}
                  className="mt-0.5 rounded border-ed-border bg-ed-surface accent-[#C99A58]"
                />
                <span>I agree to receive SR Clothing updates and seasonal notes.</span>
              </label>
            </form>
          </div>
        </div>

        <div className="border-t border-ed-border/70 px-4 sm:px-6 lg:px-10 py-5 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ed-muted">
          <span>© {new Date().getFullYear()} {storeProfile.brand_name || 'SR Clothing'}. All rights reserved.</span>
          <span>Luxury Modern Essentials</span>
        </div>
      </footer>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-ed-surface border-r border-ed-border h-full flex flex-col p-6 z-10 shadow-ed">
            <div className="flex items-center justify-between pb-6 border-b border-ed-border">
              <BrandMark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-ed-secondary hover:bg-ed-surface-raised"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-6 space-y-2">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-4 py-3.5 rounded-xl text-base transition-colors ${
                      isActive
                        ? 'bg-ed-surface-raised text-ed-accent-light border border-ed-border-strong'
                        : 'text-ed-primary hover:bg-ed-surface-raised'
                    }`
                  }
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-4 h-4 text-ed-muted" />
                </NavLink>
              ))}
              <div className="pt-4 mt-4 border-t border-ed-border space-y-2">
                <Link
                  to={user ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-3 rounded-xl text-sm text-ed-secondary hover:bg-ed-surface-raised"
                >
                  {user ? 'My Account & Orders' : 'Sign In / Create Account'}
                </Link>
                <Link
                  to="/cart"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-3 rounded-xl text-sm text-ed-secondary hover:bg-ed-surface-raised"
                >
                  Shopping Bag ({itemCount})
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}

      {/* Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4" role="dialog" aria-modal="true" aria-label="Search Catalogue">
          <div className="w-full max-w-2xl rounded-2xl bg-ed-surface border border-ed-border shadow-ed overflow-hidden">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 px-4 py-3 border-b border-ed-border">
              <Search className="w-5 h-5 text-ed-accent-light shrink-0" aria-hidden="true" />
              <label htmlFor="overlay-search-input" className="sr-only">Search SR Clothing</label>
              <input
                id="overlay-search-input"
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search garments, fabrics, or categories..."
                className="flex-1 bg-transparent text-ed-primary placeholder:text-ed-muted text-sm sm:text-base py-2 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-ed-muted hover:text-ed-primary px-2 py-1"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-ed-secondary hover:bg-ed-surface-raised"
              >
                <X className="w-5 h-5" />
              </button>
            </form>

            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {!searchQuery.trim() ? (
                <div className="py-6 text-center text-xs text-ed-muted space-y-3">
                  <p>Explore by department or enter a product name.</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {['Men', 'Women', 'Kids', 'New Arrivals'].map((term) => (
                      <Link
                        key={term}
                        to={term === 'New Arrivals' ? '/new-arrivals' : `/${term.toLowerCase()}`}
                        onClick={() => setSearchOpen(false)}
                        className="px-3.5 py-1.5 rounded-full bg-ed-surface-raised border border-ed-border text-ed-secondary hover:border-ed-border-strong hover:text-ed-primary"
                      >
                        {term}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : searching ? (
                <p className="py-8 text-center text-sm text-ed-muted">Searching catalogue...</p>
              ) : searchResults.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-sm text-ed-primary">No matching pieces found for &ldquo;{searchQuery}&rdquo;.</p>
                  <Link
                    to="/shop"
                    onClick={() => setSearchOpen(false)}
                    className="inline-block text-xs text-ed-accent-light hover:underline"
                  >
                    Browse full collection
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {searchResults.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-ed-surface-raised transition-colors"
                    >
                      <div className="w-12 h-16 rounded-lg bg-ed-canvas-soft overflow-hidden shrink-0 border border-ed-border">
                        {p.primaryImage && <img src={p.primaryImage} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ed-primary truncate">{p.name}</p>
                        <p className="text-xs text-ed-muted capitalize">{p.department} • {p.category?.name || 'Apparel'}</p>
                      </div>
                      <span className="text-sm font-semibold text-ed-accent-light tabular-nums">
                        {formatINR(p.effectivePrice)}
                      </span>
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full mt-2 py-2.5 text-xs text-center text-ed-accent-light hover:underline"
                  >
                    View all results for &ldquo;{searchQuery}&rdquo;
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-out Shopping Bag Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
          <div className="fixed inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-md bg-ed-surface border-l border-ed-border h-full flex flex-col z-10 shadow-ed">
            <div className="flex items-center justify-between px-6 py-4 border-b border-ed-border">
              <div>
                <h2 className="font-serif text-xl text-ed-primary">Your Bag</h2>
                <p className="text-xs text-ed-muted tabular-nums">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close bag"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-ed-secondary hover:bg-ed-surface-raised"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ShoppingBag className="w-10 h-10 mx-auto text-ed-muted opacity-50" aria-hidden="true" />
                  <p className="font-serif text-lg text-ed-primary">Your shopping bag is empty</p>
                  <p className="text-xs text-ed-muted">Explore Men, Women, and Kids collections to begin.</p>
                  <EditorialButton
                    variant="outlineGold"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/shop');
                    }}
                  >
                    Explore Catalogue
                  </EditorialButton>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.variant_id}
                    className="flex gap-3.5 p-3 rounded-2xl bg-ed-surface-raised border border-ed-border"
                  >
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="w-20 h-24 rounded-xl overflow-hidden bg-ed-canvas-soft shrink-0 border border-ed-border"
                    >
                      {item.product.imageUrl && (
                        <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                      )}
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.product.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-medium text-ed-primary hover:text-ed-accent-light line-clamp-1"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variant_id)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-ed-muted hover:text-ed-error p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-ed-muted mt-0.5">
                        {item.colour?.name} • Size {item.size?.code}
                      </p>
                      <div className="mt-auto pt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-ed-border bg-ed-surface">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.variant_id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center text-ed-secondary hover:text-ed-primary"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs tabular-nums text-ed-primary">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.variant_id, Math.min(item.stock_quantity, item.quantity + 1))}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center text-ed-secondary hover:text-ed-primary"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-ed-primary tabular-nums">
                          {formatINR(item.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-ed-border bg-ed-canvas-soft space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ed-secondary">Subtotal</span>
                  <span className="font-semibold text-ed-primary text-base tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <p className="text-xs text-ed-muted">Shipping and applicable taxes calculated at checkout.</p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <EditorialButton
                    variant="secondary"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/cart');
                    }}
                  >
                    View Bag
                  </EditorialButton>
                  <EditorialButton
                    variant="primary"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/checkout');
                    }}
                  >
                    Checkout
                  </EditorialButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
