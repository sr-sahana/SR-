# SR CLOTHING — DESIGN SYSTEM & WEBSITE DESIGN BLUEPRINT

**Document:** `ref/DESIGN.md`  
**Project:** SR Clothing — fashion e-commerce  
**Design direction:** Dark Editorial Luxury  
**Status:** Reference-derived design specification  
**Primary reference:** Uploaded Daylog fashion-shopping interface screenshot  
**Purpose:** This document is the primary visual and UX design source for future implementation.

---

## 0. How to interpret this document

This specification separates three kinds of information:
- **Visible in reference:** Directly observable in the supplied static screenshot.
- **Estimated:** Approximate visual values inferred from the screenshot. They are starting points, not measured source values.
- **Recommended / inferred:** Proposed behavior or adaptation for SR Clothing. These details are not proven by the static image.

The screenshot is a portrait, angled mockup of a dark fashion-shopping interface. It shows a side category rail, a featured trench-coat product panel, related products, service assurances, and purchase actions. It does not prove how the actual website behaves on desktop, tablet, or mobile.

Do not reproduce the Daylog name, its exact artwork, exact product photography, exact copy, or its composition pixel-for-pixel. Use the visual principles as inspiration and create an original SR Clothing experience.

---

## 1. Design philosophy and visual direction

### 1.1 Design concept
**Dark Editorial Luxury** — a refined fashion storefront built around deep charcoal surfaces, warm champagne accents, elegant serif headlines, restrained interface typography, and high-quality clothing photography.

The experience should feel:
- Premium and composed rather than flashy.
- Fashion-editorial rather than like a generic marketplace.
- Immersive while remaining easy to shop.
- Dark and atmospheric, with enough contrast for readability.
- Product-led: clothing photography remains the visual focus.
- Consistent across Men, Women, and Kids collections.

### 1.2 Brand adaptation
The reference uses the wordmark "Daylog" and a Women category. Replace these with SR Clothing brand assets and a store-wide information architecture.

Suggested brand expression:
- **Brand name:** SR CLOTHING
- **Optional brand line:** Style beyond seasons.
- **Personality:** confident, contemporary, elegant, inclusive.
- **Audience:** shoppers browsing Men, Women, and Kids clothing.
- **Visual signature:** charcoal/black, warm ivory text, champagne-gold highlights, warm neutral product imagery.

Do not force every page to be dark. Use dark surfaces as the core brand expression while allowing product photography and occasional warm ivory editorial sections to create visual rhythm.

### 1.3 Design principles
1. **Clarity before decoration:** navigation, size selection, price, availability, and purchase actions must be immediately understandable.
2. **Restrained luxury:** use gold as an accent, not as a large background colour everywhere.
3. **Strong product imagery:** clothing fit, texture, colour, and silhouette must be easy to evaluate.
4. **Consistent component language:** cards, buttons, inputs, icons, and overlays should share a coherent radius, border, and spacing system.
5. **Responsive by design:** do not shrink the desktop composition into a phone; reorganize it for small screens.
6. **Accessible contrast and controls:** visual elegance must not make the store difficult to use.

---

## 2. Reference analysis: visible, estimated, and inferred

### 2.1 Directly visible in the screenshot
- A near-black/charcoal overall interface.
- A tall left-side navigation panel with rounded corners.
- A hamburger/menu icon near the top of that panel.
- A small serif "Daylog" wordmark.
- A "Women" category heading.
- A vertical category list: New In, Dresses, Tops, Outerwear, Pants, Shoes, Bags, Accessories.
- Small circular or rounded category thumbnails.
- An outlined/highlighted Outerwear selection with a warm gold edge.
- A seasonal campaign tile near the bottom of the side rail.
- A top search field with a search icon.
- Wishlist and shopping-bag icons at the upper right, with a small quantity badge.
- A large featured product panel for a beige trench coat.
- "New Arrival" label, product title, short description, price, colour swatches, and size choices.
- A large product image occupying the right side of the featured panel.
- Share and wishlist controls near the product image.
- A "You May Also Like" section with four related product cards.
- A bottom assurance row for free shipping, easy returns, and secure payment.
- A prominent gold "ADD TO BAG" button and a dark "BUY NOW" button.
- Rounded panels, subtle outlines, soft shadows, warm highlights, and a dark background.

### 2.2 Estimated visual values
These values are approximations based on the displayed screenshot. They are not exact source design tokens.

| Property | Suggested starting estimate |
|---|---|
| Main canvas | `#171717` to `#1C1B1A` |
| Elevated panel | `#222120` |
| Secondary panel | `#292725` |
| Primary text | `#F4F0E9` |
| Secondary text | `#B8B0A5` |
| Muted text | `#81796F` |
| Champagne accent | `#C99A58` |
| Pale gold highlight | `#E0B978` |
| Hairline border | `rgba(235, 222, 202, 0.12)` |
| Main panel radius | approximately `22–30 px` |
| Product card radius | approximately `12–18 px` |
| Control radius | approximately `10–16 px` |
| Small icon size | approximately `16–20 px` |
| Featured heading | approximately `28–36 px` in the mockup's apparent scale |
| Body copy | approximately `11–14 px` in the mockup's apparent scale |

The screenshot is perspective-angled and has no inspectable source CSS. All measurements above are design estimates and must be tuned against actual browser rendering.

### 2.3 Behaviors inferred or recommended
The screenshot suggests, but does not prove:
- The hamburger opens or collapses navigation.
- Category rows navigate to collection pages.
- Search accepts product queries and displays results or suggestions.
- Wishlist and bag icons open saved items and cart views.
- Colour swatches change the selected product colour and imagery.
- Size chips select a size.
- Share opens native or custom sharing options.
- Product cards open product detail pages.
- The carousel arrow advances related products.
- "ADD TO BAG" adds the chosen variant to the cart.
- "BUY NOW" begins checkout.
- The campaign tile opens a collection.
- Assurance items link to policy information.

These are recommended interaction patterns for SR Clothing, not verified features of the reference.

---

## 3. Complete colour system

### 3.1 Core palette

| Token | HEX / value | Intended use |
|---|---|---|
| `color.canvas` | `#171717` | Main dark page background |
| `color.canvas-soft` | `#1D1C1B` | Alternate page region |
| `color.surface` | `#222120` | Main cards and panels |
| `color.surface-raised` | `#2A2826` | Elevated cards, popovers |
| `color.surface-hover` | `#33302C` | Hover/active surface |
| `color.text-primary` | `#F4F0E9` | Main headings and important text |
| `color.text-secondary` | `#C3BAAE` | Descriptions and supporting text |
| `color.text-muted` | `#92897E` | Metadata and helper labels |
| `color.accent` | `#C99A58` | Primary gold accent |
| `color.accent-light` | `#E0B978` | Highlight and hover accent |
| `color.accent-deep` | `#956B36` | Deep gold details |
| `color.border` | `#403B35` | Subtle panel outlines |
| `color.border-strong` | `#66533C` | Selected or focused gold outline |
| `color.success` | `#78A88A` | Success and confirmation |
| `color.warning` | `#D5A45F` | Stock or caution notice |
| `color.error` | `#D47770` | Validation and error states |

These are proposed design tokens inspired by the screenshot's visual appearance, not sampled source values.

### 3.2 Colour usage rules
- Use charcoal for the page canvas and most interface surfaces.
- Use warm ivory for primary text; avoid pure white as the dominant text colour.
- Use muted warm grey for secondary copy, but maintain readable contrast.
- Reserve champagne gold for primary actions, selected states, small highlights, and key price/label details.
- Do not use gold for every icon, border, and label. Too much gold weakens its premium effect.
- Product images should retain their natural colours. Do not apply a dark filter that changes the perceived garment colour.
- Use success green and error red only for semantic feedback.

### 3.3 Gradients
Recommended subtle gradients:
- **Page atmosphere:** `linear-gradient(135deg, #1B1A19 0%, #141414 65%, #201D19 100%)`
- **Gold action:** `linear-gradient(135deg, #E0B978 0%, #C99A58 55%, #B98243 100%)`
- **Raised panel:** `linear-gradient(145deg, rgba(255,255,255,0.035), rgba(255,255,255,0.008))`

Gradients are recommendations. Keep them low-contrast and avoid metallic, glossy effects that compete with product imagery.

---

## 4. Typography system

### 4.1 Font direction
Use a high-contrast or editorial serif for display headings and a modern sans-serif for interface text.

Recommended pairing:
- **Display / editorial:** Cormorant Garamond or Playfair Display.
- **UI / body:** DM Sans or Inter.

Choose one serif and one sans-serif family for the full product. Avoid mixing many typefaces.

### 4.2 Type scale
Suggested desktop starting scale:

| Token | Size | Weight | Use |
|---|---:|---:|---|
| `type.display` | 52–64 px | 400 | Large campaign headline |
| `type.h1` | 40–48 px | 400 | Page hero heading |
| `type.h2` | 30–36 px | 400 | Featured product / section title |
| `type.h3` | 22–26 px | 500 | Card or subsection heading |
| `type.h4` | 18–20 px | 500 | Product title |
| `type.body-lg` | 16–18 px | 400 | Intro copy |
| `type.body` | 14–16 px | 400 | Standard content |
| `type.caption` | 12–13 px | 400 | Product metadata |
| `type.micro` | 11–12 px | 500 | Compact labels; use sparingly |

Use fluid scaling where appropriate. On mobile, reduce display sizes without making body text or control labels too small.

### 4.3 Typography rules
- Serif headings should feel elegant, not overly ornamental.
- Use regular or medium weights for most display text.
- Use sans-serif for navigation, prices, buttons, filters, forms, and utility text.
- Use sentence case for most interface labels.
- Use uppercase sparingly for small editorial labels or tracking text.
- Keep paragraph line length comfortable and line height around `1.45–1.7`.
- Product names and prices must remain easy to scan.
- Do not use tiny low-contrast text for important product information.

---

## 5. Spacing, sizing, and layout system

### 5.1 Spacing scale
Use a consistent 4 px base scale.

| Token | Value | Typical use |
|---|---:|---|
| `space-1` | 4 px | Icon/text micro gap |
| `space-2` | 8 px | Tight control spacing |
| `space-3` | 12 px | Compact card spacing |
| `space-4` | 16 px | Standard component gap |
| `space-5` | 20 px | Card internal spacing |
| `space-6` | 24 px | Section/component spacing |
| `space-8` | 32 px | Large component spacing |
| `space-10` | 40 px | Section separation |
| `space-12` | 48 px | Large section separation |
| `space-16` | 64 px | Desktop section spacing |
| `space-20` | 80 px | Large editorial spacing |

### 5.2 Grid and container guidance
Recommended implementation starting points:
- Main content max-width: `1440 px`.
- Wide desktop page gutters: `40–64 px`.
- Standard desktop gutters: `24–40 px`.
- Tablet gutters: `20–28 px`.
- Mobile gutters: `16–20 px`.
- Product grid gap: `16–24 px` desktop, `10–14 px` mobile.
- Section vertical spacing: `56–88 px` desktop, `36–56 px` mobile.

These are implementation recommendations, not dimensions measured from the angled reference.

### 5.3 Layout structure
The screenshot uses a sidebar-plus-content composition. Adapt it as follows:

- **Desktop:** Header row across the top with brand, primary navigation, search, account, wishlist, and cart. Optional secondary category navigation or collection sidebar on selected shop pages. Main content area with a large featured product/editorial panel. Related products in a responsive horizontal row or grid. Service assurance row near purchase area or page footer. Full footer with customer support, policies, and social links.
- **Tablet:** Replace a permanently wide sidebar with a compact category navigation or drawer. Reduce the number of visible product columns. Keep search, wishlist, and cart easy to reach.
- **Mobile:** Use a compact top header. Put navigation in a slide-out drawer or full-screen menu. Keep search accessible through an icon or expandable search field. Use one or two product columns depending on viewport width. Stack product detail imagery and purchase information vertically. Use a sticky add-to-bag region only where it does not obscure content.

---

## 6. Page structure and section layouts

### 6.1 Homepage
Recommended order:
1. Optional announcement strip for delivery, promotion, or new collection.
2. Main header with SR Clothing identity and shopping utilities.
3. Hero campaign with fashion photography, short headline, and clear CTA.
4. Shop by category: Men, Women, Kids.
5. New arrivals product grid.
6. Featured collection/editorial story.
7. Best sellers or curated selection.
8. Seasonal campaign banner.
9. Brand story or craftsmanship section.
10. Customer reviews or social proof, if genuine.
11. Newsletter signup.
12. Footer with support, policies, social links, and payment/delivery information.

Use the reference's dark atmosphere and large product focus, but do not make the homepage a single product detail screen.

### 6.2 Collection / category page
- Breadcrumbs.
- Category heading and short description.
- Optional collection image/banner.
- Filter and sort controls.
- Product count.
- Product grid.
- Applied filter chips and clear-all action.
- Pagination or load-more pattern.
- Helpful empty state when no products match.

Suggested filters for apparel: Category and subcategory, Size, Colour, Price range, Fit or style where product data supports it, Availability, Sort by newest, popularity, and price. Filters must reflect actual inventory and product attributes. Never show a filter option that has no matching products.

### 6.3 Product detail page
Use the screenshot's featured product panel as inspiration, but build a complete, accessible product page:
- Breadcrumbs.
- Image gallery with thumbnails and zoom.
- Product name, price, and genuine discount if applicable.
- Colour/variant selector with selected state.
- Size selector with clear selected state.
- Size guide and fit notes.
- Stock/availability message.
- Quantity control if appropriate.
- Primary Add to Bag action.
- Secondary Buy Now action only if the checkout flow supports it.
- Delivery estimate and return information.
- Description, material, care, and fit details.
- Reviews and ratings only when genuine data exists.
- Related products / complete-the-look suggestions.

On mobile, place purchase controls close to the size selector and consider a sticky bottom purchase bar. Ensure it does not cover content or keyboard focus.

### 6.4 Cart and checkout
**Cart:** Product thumbnail, Product title, selected colour and size, Quantity control, Item price and subtotal, Remove/save-for-later actions, Shipping threshold message only when configured accurately, Clear checkout CTA.

**Checkout:** Simple step progression, Guest checkout where supported, Address and contact forms with clear labels, Delivery method and costs, Payment methods actually supported by the business, Final order summary, Validation errors next to relevant fields, Clear order confirmation.

Do not imply secure payment, free shipping, or a return period unless the business has actually configured those policies.

### 6.5 Customer account
- Sign in / registration.
- Profile details.
- Address book.
- Orders and order tracking.
- Wishlist.
- Returns/cancellations where supported.
- Password and security settings.

### 6.6 Supporting pages
Design consistent pages for About, Contact, FAQ, Shipping, Returns, Privacy, Terms, and size guide. Reuse the same typography, surface, spacing, and button tokens.

---

## 7. Navigation and header design

### 7.1 Desktop header
- Left: SR Clothing wordmark.
- Centre: Men, Women, Kids, New Arrivals, Collections (adapt to actual catalogue).
- Right: Search, Account, Wishlist, Cart.
- Optional announcement strip above the header.
- Header should be calm and compact. Avoid excessive menu items.

### 7.2 Category navigation
- Use Men, Women, and Kids as primary departments.
- Each department can reveal relevant subcategories.
- Use category thumbnails only when they improve recognition.
- Highlight the active category with a subtle gold border or background tint.
- Ensure the selected state is not communicated by colour alone.

### 7.3 Mobile navigation
- Menu button opens a drawer or full-screen navigation.
- Include clear close control and logical focus order.
- Show Men, Women, Kids as prominent first-level choices.
- Keep cart and search reachable.
- Avoid hover-only navigation.
- Close the drawer after navigation and support Escape key.

### 7.4 Search
Search should: have a visible label or accessible name, support product names and relevant catalogue terms, show a clear empty state, display suggestions only when useful, preserve keyboard navigation, and make clear-search and submit actions understandable.

---

## 8. Product cards and product display system

### 8.1 Card anatomy
Each product card may contain:
1. Product image.
2. Optional badge such as New or Sale, only when accurate.
3. Wishlist control.
4. Product name.
5. Price.
6. Optional colour swatches or variant count.
7. Optional quick-add control.

### 8.2 Image treatment
- Use consistent image ratios within each collection grid.
- Recommended starting ratio: `3:4` or `4:5` portrait for apparel.
- Use `object-fit: cover` for editorial/model imagery where cropping is intentional.
- Use `object-fit: contain` for isolated product imagery when the full garment must remain visible.
- Keep backgrounds consistent within a product family.
- Provide alternate angles and detail shots on the product page.
- Do not crop out important garment features.
- Avoid applying colour overlays that misrepresent the garment.

### 8.3 Card visual style
- Dark raised surface or image-first card.
- Subtle 1 px border.
- Rounded corners around `12–18 px` (estimated recommendation).
- Soft shadow, not a heavy floating effect.
- Product image should dominate.
- Text area should be calm and compact.
- Gold used only for selected/important states.

### 8.4 Product card interactions
- **Hover:** slight image scale or alternate image, where a suitable alternate exists.
- **Wishlist:** toggles saved state with accessible feedback.
- **Quick add:** opens size/variant selection when necessary; do not silently add an arbitrary size.
- **Card click:** opens the product detail page.
- **Keyboard focus:** visible outline and equivalent access to all actions.

---

## 9. Buttons, badges, icons, and UI components

### 9.1 Button hierarchy
- **Primary button:** Champagne-gold fill, dark readable label, rounded rectangle, medium or semibold sans-serif text. Used for Add to Bag, Continue to Checkout, and key actions.
- **Secondary button:** Dark or transparent surface, subtle border, light text. Used for Buy Now, View Collection, and secondary actions.
- **Tertiary / text action:** No filled background, clear hover/focus state. Used for Learn More, Size Guide, and inline actions.
- **Suggested heights:** Desktop standard `46–52 px`, Mobile standard `48–56 px`, Compact controls `36–42 px`.

### 9.2 Button states
Specify default, hover, pressed, focus-visible, disabled, and loading states. Do not communicate disabled/loading state through opacity alone; retain readable labels and clear feedback.

### 9.3 Badges
Use compact badges for New, Sale, Limited, or Low Stock only when accurate. Keep badges small and avoid multiple competing badges on one product card.

### 9.4 Icons
- Use one consistent outline icon family.
- Keep stroke weight consistent.
- Suggested visual size: `18–22 px` for header utilities, `16–18 px` for card actions.
- Provide accessible labels for icon-only controls.
- Do not use emoji as production interface icons.
- Use a filled or otherwise distinct state for active wishlist if appropriate.

### 9.5 Form controls
Inputs, selects, size chips, swatches, checkboxes, and quantity controls must have: clear labels, visible focus state, error and disabled states, adequate touch target, and a selected state that does not depend on colour alone.

---

## 10. Backgrounds, gradients, shadows, glass effects, and depth

### 10.1 Surface layering
- Level 0: page canvas.
- Level 1: card/panel surface.
- Level 2: raised card, menu, popover.
- Level 3: modal or drawer.

### 10.2 Borders and shadows
- Suggested subtle shadow: `0 12px 32px rgba(0, 0, 0, 0.28)`
- Border: `1px solid rgba(238, 226, 208, 0.10)`
- Avoid stacking multiple strong shadows.

### 10.3 Glassmorphism
Apply only to overlays, floating controls, or selected panels. Keep blur modest, preserve opaque fallback surfaces, ensure text contrast remains sufficient, and avoid applying blur to every card.

### 10.4 Glow and lighting
Use only very subtle warm highlights around selected states or the primary CTA. Do not use large neon glows.

---

## 11. Animation and interaction specifications

### 11.1 Motion principles
Motion should clarify state changes and provide feedback. Prefer short, subtle transitions, avoid continuous decorative motion, do not delay essential shopping actions, and respect `prefers-reduced-motion`.

### 11.2 Suggested timing

| Interaction | Suggested duration |
|---|---:|
| Button hover/press | 120–180 ms |
| Icon state change | 140–200 ms |
| Card image transition | 220–320 ms |
| Dropdown/drawer | 220–300 ms |
| Modal entrance | 180–260 ms |
| Section reveal | 350–550 ms |

### 11.3 Motion recommendations
Product card subtle scale/crossfade; slide/fade navigation drawer; fade/expand search panel; immediate Add to Bag feedback and cart count update; active-state wishlist transition; colour & size immediate selection updates; concise confirmation toast with link to cart; horizontal related products scroll. Avoid scroll-jacking, long intro animations, excessive parallax, or layout shifts.

---

## 12. Responsive design rules and breakpoints

| Name | Suggested range | Layout guidance |
|---|---|---|
| Small mobile | below 480 px | Single-column details; compact header |
| Large mobile | 480–767 px | One/two product columns as space permits |
| Tablet | 768–1023 px | Compact navigation; two/three columns |
| Desktop | 1024–1439 px | Full navigation; multi-column grid |
| Wide desktop | 1440 px and above | Max-width content; spacious layout |

Use fluid containers, prevent horizontal overflow, reflow desktop sidebar into a drawer or compact category selector, reduce columns progressively, and test long product names, unavailable sizes, large prices, and empty states.

---

## 13. Mobile-specific UI/UX behavior

- Compact top bar with menu, logo, search, and cart.
- Drawer navigation for departments.
- Search overlay or dedicated search screen.
- Product listing filters in a bottom sheet or full-screen panel.
- Product cards with clear image, name, price, and wishlist action.
- Product detail gallery with swipe support and visible image count.
- Size selection presented as large, easy-to-tap chips; size guide reachable beside it.
- Sticky Add to Bag area where useful and safe-area aware.
- Cart summary with clear checkout action; no hover-dependent content.

---

## 14. Image and asset guidelines

- Editorial fashion photography with warm neutral or controlled studio backgrounds.
- Accurate garment colours; consistent lighting and crop within a collection.
- Mix of model-worn, product-only, close-up fabric detail, and lifestyle imagery across Men, Women, and Kids.
- High-resolution sources, responsive sizing, consistent aspect ratios, meaningful alt text, minimal layout shifts.
- Create original SR Clothing wordmark and logo assets; never reuse Daylog branding or screenshots.

---

## 15. Component design specifications

Core component system: `AnnouncementBar`, `SiteHeader`, `DesktopMegaMenu`, `MobileNavDrawer`, `SearchOverlay`, `CategoryTile`, `HeroCampaign`, `ProductCard`, `ProductGrid`, `ProductGallery`, `VariantSelector`, `PriceDisplay`, `AddToBagButton`, `CartDrawer`, `FilterPanel`, `ServiceAssurance`, `NewsletterForm`, `ReviewSummary`, `SiteFooter`, `Toast`, `Modal / Dialog`. Each component supports loading, empty, error, disabled, and selected states where relevant.

---

## 16. Accessibility and usability guidelines

Target **WCAG 2.2 AA**: sufficient text/UI contrast, semantic headings, form labels, accessible names for icon-only controls, full keyboard accessibility, visible focus indicators, never rely on colour alone, meaningful alt text, screen reader announcements for cart/form updates, managed modal/drawer focus, ~44 × 44 CSS px touch targets, reduced-motion support, and specific inline error messages.

---

## 17. Frontend implementation recommendations

Maintain one central source for design tokens (colours, typography, spacing, radius, shadows, borders, breakpoints, motion, layers). Reuse shared components across homepage, collection, and detail pages. Optimize image loading and reserve dimensions. Ensure every visual control maps to real functionality (search, filters, sort, variants, wishlist, cart, checkout).

---

## 18. Design quality checklist

- [ ] SR Clothing identity is original and consistent.
- [ ] Dark Editorial Luxury direction is maintained.
- [ ] Champagne gold is used selectively.
- [ ] Serif and sans-serif typography are consistent.
- [ ] Surface, border, radius, and shadow tokens are reused.
- [ ] Homepage hierarchy, Men/Women/Kids discovery, desktop & mobile nav, and search are clear.
- [ ] Product imagery, cards, filters, sorting, variants, size guide, Add to Bag, Cart, and Checkout work accurately.
- [ ] WCAG 2.2 AA contrast, keyboard focus, touch targets, and reduced motion are verified.

---

## 19. Implementation priorities

1. **Priority 1 — Core identity:** SR Clothing wordmark, charcoal/ivory/champagne palette, serif + sans-serif pairing, spacing/radius/border/shadow tokens.
2. **Priority 2 — Shopping foundations:** Header/navigation, Men/Women/Kids categories, product cards/grid, product detail, variant & size selection, cart & checkout.
3. **Priority 3 — Editorial experience:** Homepage hero, featured collections, seasonal campaign tiles, brand story, related products.
4. **Priority 4 — Interaction polish:** Search overlay, drawer/mega menu, wishlist/cart feedback, transitions, filters & sorting.
5. **Priority 5 — Responsive and quality refinement:** Mobile/tablet layouts, accessibility review, performance, empty/error/loading states.

---

## 20. Final design direction summary

Preserve deep charcoal/near-black surfaces, warm ivory typography, restrained champagne-gold accents, elegant serif editorial headings, clean sans-serif UI text, rounded dark product panels, soft borders/shadows, large art-directed fashion imagery, clear variants/purchase actions, and related recommendations. Adapt for SR Clothing across Men, Women, and Kids with accessible, functional, responsive commerce flows.
