# FILE_MAP.md

**Last Updated:** 2026-12-03

---

## Root & Configuration Files
| Path | Purpose | Status |
|---|---|---|
| `package.json` | Vite + React + Tailwind + Supabase dependencies & scripts | Created |
| `vite.config.js` | Vite build configuration | Created |
| `tailwind.config.js` | SR Clothing luxury palette (`#171717`, `#F7F4EF`, `#D6B76A`, `#FFFFFF`) & typography tokens | Created |
| `postcss.config.js` | PostCSS Tailwind & Autoprefixer pipeline | Created |
| `eslint.config.js` | ESLint configuration for React JSX | Created |
| `index.html` | HTML entry loading Playfair Display + DM Sans fonts & favicon | Created |
| `.env.example` | Frontend environment variable template (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) | Created |
| `.gitignore` | Ignores `node_modules/`, `dist/`, `.env*` secrets | Created |
| `database_setup.sql` | Single consolidated PostgreSQL setup script (schema, triggers, RPCs, RLS, storage, seeds) | Created |
| `MANUAL_SUPABASE_SETUP.md` | Step-by-step manual Supabase SQL Editor & verification guide (`database_setup.sql` / `database_setup_fixed.sql`) | Updated |
| `database_setup.sql` | 34-section consolidated PostgreSQL setup script (fresh install & non-destructive idempotent guide) | Created |
| `supabase/migrations/database_setup_fixed.sql` | Earlier consolidated PostgreSQL setup script (deployed to live Supabase) | Verified |
| `public/sr-logo.png` | Official SR Clothing monogram logo | Created |
| `server/package.json` | Trusted Node.js + Express.js backend manifest & scripts | Created |
| `server/.env.example` | Server-only environment variable template (`PORT`, `SUPABASE_SERVICE_ROLE_KEY`, payment/courier secrets) | Created |
| `server/src/app.js` & `server/src/index.js` | Express application (`helmet`, `cors`, routes, error handlers) and HTTP server entry | Created |
| `server/src/config/env.js` & `server/src/lib/supabaseAdmin.js` | Backend env loader & Supabase auth/service-role clients | Created |
| `server/src/middleware/auth.js` & `errorHandler.js` | JWT verification, `requireRole`, `requireStaffPermission`, and error middleware | Created |
| `server/src/routes/*` | `healthRoutes.js` (`/api/health`), `paymentRoutes.js` (Phase 5 stubs), `shippingRoutes.js` (Phase 5 stubs) | Created |

## Frontend Core (`src/`)
| Path | Purpose |
|---|---|
| `src/main.jsx` | React root mount |
| `src/App.jsx` | Router wiring `/admin/login` and protected `/admin/*` portal |
| `src/index.css` | Tailwind directives, CSS variables, focus styles, reduced-motion support |
| `src/lib/supabaseClient.js` | Supabase client initialization, env validation, error normalizer |
| `src/lib/formatters.js` | INR formatting, dates, slugs, discount % calculation |
| `src/lib/csvExport.js` | CSV download helper for inventory reports |
| `src/lib/invoiceRenderer.js` | Printable Order Receipt / GST Tax Invoice generator |
| `src/context/ToastContext.jsx` | Accessible toast notification system |
| `src/context/AuthContext.jsx` | Supabase session + `user_roles` backend Admin verification |

## Reusable UI & Layout (`src/components/`)
| Path | Purpose |
|---|---|
| `src/components/ui/Button.jsx` | Branded button variants (`primary`, `gold`, `secondary`, `danger`, `ghost`) |
| `src/components/ui/FormControls.jsx` | Accessible `Input`, `Textarea`, `Select` with error states |
| `src/components/ui/Modal.jsx` | Keyboard-accessible modal dialog (`Escape` support) |
| `src/components/ui/Display.jsx` | `Badge`, `StatusBadge`, `Card`, `PageHeader`, `LoadingState`, `EmptyState` |
| `src/components/admin/AdminGuard.jsx` | Protects `/admin/*` and shows clear setup notice if `.env.local` missing |
| `src/components/admin/AdminLayout.jsx` | Responsive dark sidebar, mobile drawer, notification bell, sign out |

## Supabase Services (`src/services/`)
| Path | Purpose |
|---|---|
| `src/services/crudHelper.js` | Shared query executor, activity log wrapper, generic table CRUD factory |
| `src/services/storageService.js` | Validated image uploads/deletes to `product-media` and `site-assets` |
| `src/services/catalogService.js` | CRUD for `brand_lines`, `categories`, `suppliers`, `sizes`, `colours` |
| `src/services/productService.js` | Products, multi-image gallery, primary image RPC, and variant CRUD |
| `src/services/inventoryService.js` | Variant stock lookup, `admin_adjust_variant_stock` RPC, movement ledger |
| `src/services/orderService.js` | Order joins, status updates, `admin_cancel_order` RPC, payments, return reviews |
| `src/services/peopleService.js` | Customer directory/history and Staff role + granular permission assignment |
| `src/services/marketingAndSettingsService.js` | Coupons, shipping methods, `tax_settings`, `business_settings`, `site_content`, notifications, logs, dashboard KPIs |

## Admin Pages (`src/pages/admin/`)
| Path | Route |
|---|---|
| `AdminLoginPage.jsx` | `/admin/login` |
| `AdminDashboardPage.jsx` | `/admin` |
| `AdminProductsPage.jsx` | `/admin/products` |
| `AdminCategoriesPage.jsx` | `/admin/categories` |
| `AdminBrandsPage.jsx` | `/admin/brands` |
| `AdminAttributesPage.jsx` | `/admin/attributes` |
| `AdminSuppliersPage.jsx` | `/admin/suppliers` |
| `AdminInventoryPage.jsx` | `/admin/inventory` |
| `AdminOrdersPage.jsx` | `/admin/orders` |
| `AdminCouponsPage.jsx` | `/admin/coupons` |
| `AdminCustomersPage.jsx` | `/admin/customers` |
| `AdminStaffPage.jsx` | `/admin/staff` |
| `AdminContentPage.jsx` | `/admin/content` |
| `AdminShippingPage.jsx` | `/admin/shipping` |
| `AdminSettingsPage.jsx` | `/admin/settings` |
| `AdminActivityPage.jsx` | `/admin/activity` |
| `ref/DESIGN.md` | SR Clothing Dark Editorial Luxury design system & blueprint | Created |
| `ref/PROJECT_OVERVIEW.md` | SR Clothing Project Overview & initial business requirements | Created |
| `supabase/migrations/0002_storefront_place_order_and_customer_rpcs.sql` | Storefront `preview_checkout_quote`, `place_order`, and review guard RPCs/triggers | Created |
| `src/lib/recentlyViewed.js` | Browser-persisted recently viewed product IDs helper (`sr_clothing_recently_viewed`) | Created |
| `src/context/StoreSettingsContext.jsx` | Public bootstrap state (categories, brand lines, sizes, colours, CMS, shipping, profile) | Created |
| `src/context/CartContext.jsx` | Shopping bag state (guest `localStorage` + DB sync & login merge) | Created |
| `src/context/WishlistContext.jsx` | Saved wishlist state (guest `localStorage` + DB sync & login merge) | Created |
| `src/services/storefrontService.js` | Customer catalogue, cart, wishlist, addresses, reviews, quote & order RPCs | Created |
| `src/components/storefront/*` | `StorefrontLayout`, `EditorialPrimitives`, `ProductCard`, `ProductGallery`, `VariantSelector`, `SizeGuideModal` | Created |
| `src/pages/storefront/*` | `HomePage`, `ShopPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, `SupportPages` | Created |
| `src/pages/customer/*` | `CustomerAuthPages`, `CustomerGuard`, `AccountLayout`, `AccountOverviewPage`, `AccountOrdersPage`, `AccountWishlistAndRecentPages` | Created |
| `supabase/migrations/0004_razorpay_payment_integration.sql` | `payment_sessions`, `payments` gateway metadata columns, `place_razorpay_order` RPC | Created |
| `server/src/lib/razorpayClient.js` | Razorpay REST API v1 client and timing-safe HMAC-SHA256 signature verification | Created |
| `src/lib/razorpay.js` | Dynamic loader for `https://checkout.razorpay.com/v1/checkout.js` | Created |
| `src/services/paymentService.js` | Frontend API client for `/api/payments/*` endpoints | Created |
| `supabase/seed_women_20_products.sql` | SQL seed for 20 Women's products (Sarees, Kurtas, Jeans, Shirts, Sportswear) | Created |
| `server/scripts/syncWomen20Products.mjs` | Live Supabase sync script for the 20 Women's products & local `public/catalog/` images | Created |
| `vite.portal.config.js` | Shared Vite config factory for isolated portal builds & strict ports | Created |
| `apps/main/` | Isolated Customer Storefront & Client Account app (port `5173`, `dist/main`) | Created |
| `apps/admin/` | Isolated Admin Portal app (port `5174`, `dist/admin`) | Created |
| `apps/staff/` | Isolated Staff Operations Portal app (port `5175`, `dist/staff`) | Created |
| `scripts/devAll.mjs` | Multi-service launcher for Main (`5173`), Admin (`5174`), Staff (`5175`), and API (`5000`) | Created |
| `src/services/adminExtendedService.js` | Admin services for reviews moderation, payments/sessions, returns/support, and sales/product reports | Created |
| `src/pages/admin/AdminReportsPage.jsx` | `/admin/reports` — Sales, revenue, GST, payment channel, and product performance reports + CSV/print | Created |
| `src/pages/admin/AdminPaymentsPage.jsx` | `/admin/payments` — Payments ledger, Razorpay checkout sessions, refund/COD status management, CSV export | Created |
| `src/pages/admin/AdminReviewsPage.jsx` | `/admin/reviews` — Product reviews moderation (approve, reject, delete, verified-purchase badge) | Created |
| `src/pages/admin/AdminSupportPage.jsx` | `/admin/support` — Return/exchange requests & customer support tickets desk | Created |
| `src/pages/admin/AdminProfilePage.jsx` | `/admin/profile` & `/reset-password` — Admin profile editing, password change, and recovery reset | Created |
| `.ai/admin-modules.md` | Complete directory & permissions/tables map for all Admin Portal modules | Created |
