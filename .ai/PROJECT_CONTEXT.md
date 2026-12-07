# PROJECT_CONTEXT.md

**Last Updated:** 2026-12-03  
**Project Name:** SR Clothing  
**Workspace Root:** `d:\E-commercesite`

---

## 1. Project Overview

SR Clothing is a single-brand luxury fashion e-commerce platform developed as an MCA academic project with production-oriented software engineering, security, and UI/UX quality.

Although the master specification describes transforming an existing smartphone e-commerce repository into a clothing platform, **workspace inspection on 2026-12-03 confirmed that `d:\E-commercesite` currently contains no application source code, `package.json`, database migrations, or Git repository**—only the `ref/` directory with legacy smartphone reference documents and the SR Clothing monogram logo. Therefore, the implementation will begin as a clean greenfield build guided by the approved SR Clothing requirements and the verified reference assets.

---

## 2. Confirmed Brand Identity

| Attribute | Value | Status |
|---|---|---|
| Brand Name | **SR Clothing** | Confirmed |
| Business Type | Single-brand fashion e-commerce (selling own products) | Confirmed |
| Product Category | Clothing and fashion | Confirmed |
| Target Customers | Men, Women, and Kids | Confirmed |
| Business Location | Udupi, Karnataka, India | Confirmed |
| Currency | INR (`₹`, Indian Rupee) | Proposed default |
| Project Type | MCA academic project with production-oriented quality | Confirmed |
| Logo Asset | `ref/Luxury SR Clothing Monogram Logo.png` (black serif `SR` monogram with gold hanger and sweeping gold ribbon above spaced `CLOTHING` wordmark) | Verified in `ref/` |

### Brand Positioning & Voice
SR Clothing communicates:
- Luxury
- Modern fashion
- Elegance
- Confidence
- Comfort
- Premium quality
- Contemporary style

Suggested homepage copy (pending final owner sign-off):
- **Headline:** *"STYLE THAT DEFINES YOU."*
- **Brand Message:** *"Discover timeless fashion, modern essentials and premium everyday clothing."*

---

## 3. Business Model & Product Categories

- **Model:** Direct-to-consumer single-brand online storefront (not a multi-vendor marketplace).
- **Departments (Top-Level):** Men, Women, Kids.
- **Configurable Subcategories (Examples, not hardcoded):** T-shirts, Shirts, Trousers, Jeans, Dresses, Tops, Kurtis, Jackets, and other clothing types managed dynamically by Admin.
- **Clothing Product Attributes:** Product name, SKU, description, category, department, fabric, fit, pattern, size, colour, price, product images, stock availability, care instructions.
- **Variant Model:** Each Size × Colour combination is tracked as an independent `product_variants` row with its own unique SKU, stock quantity, and active status. Order line items snapshot product name, SKU, size, colour, and unit price at purchase time.

---

## 4. Confirmed Design Direction

- **Theme:** Dark Editorial Luxury (`ref/DESIGN.md`) for Customer Storefront; Luxury Ivory Workspace for Admin Portal.
- **Storefront Color Palette (`ref/DESIGN.md`):**

| Token | HEX | Role |
|---|---|---|
| `ed.canvas` | `#171717` | Main dark page background |
| `ed.canvas-soft` | `#1D1C1B` | Alternate page region |
| `ed.surface` | `#222120` | Main cards and panels |
| `ed.surface-raised` | `#2A2826` | Elevated cards, popovers |
| `ed.primary` | `#F4F0E9` | Warm ivory headings & primary text (plus occasional ivory editorial sections) |
| `ed.secondary` | `#C3BAAE` | Descriptions & supporting text |
| `ed.accent` | `#C99A58` | Primary champagne-gold accent |
| `ed.accent-light` | `#E0B978` | Highlight & hover accent |
| `ed.border` | `#403B35` | Subtle panel outlines |

- **Typography:**
  - **Headings & Editorial:** `Playfair Display`
  - **Body & UI:** `DM Sans` or `Inter`
- **Visual Principles:**
  - Editorial fashion photography and clean product grids.
  - Asymmetric campaign layouts and selective paper/collage details.
  - Restrained, accessible animations respecting `prefers-reduced-motion`.
  - WCAG 2.2 AA accessibility target and mobile-first responsiveness.

---

## 5. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React, HTML / JSX, Tailwind CSS, JavaScript | Vite + React SPA proposed (pending Phase 1 approval) |
| Backend Services | Supabase | Hosted BaaS |
| Database | PostgreSQL (via Supabase) | Not MySQL |
| Authentication | Supabase Auth | Email/password + role-based authorization |
| File Storage | Supabase Storage | Product imagery, banners, category assets |
| Hosting / VCS (Planned) | Vercel + GitHub | Documented in `DEPLOYMENT.md` |

---

## 6. External Integrations (Planned / Future)

- **Payment Gateway:** Razorpay (future integration; initial build supports Cash on Delivery and clearly labelled simulated online payments—covering UPI, Google Pay, PhonePe, debit/credit cards, net banking as demo methods).
- **Shipping / Courier Provider:** Unselected; configurable shipping rules (Standard / Express) in Admin until provider is chosen.
- **PDF Invoice Generation:** Client/server-generated downloadable receipts/invoices, keeping GST fields configurable and distinguishing non-GST receipts from legally valid GST tax invoices.
- **Email Notifications:** Future integration (order confirmation, shipping updates, password recovery via Supabase Auth).

---

## 7. Pending Decisions & Missing Information

The following items must **never** be fabricated and await project-owner confirmation (tracked in `DECISIONS.md` and `ref/PROJECT_OVERVIEW.md` Section 18):
1. Finalized SR Clothing product catalog, SKUs, pricing, genuine product photography, and confirmation of proposed **Accessories** & **Footwear** categories.
2. Legal business name, business city/state/address, brand slogan, support email/phone, and social links.
3. GST tax rates, HSN rules, GSTIN, and confirmation of downloadable PDF invoice requirements (Section 12 notes GST Registration: Registered, details pending).
4. Shipping zones, exact Standard/Express charges, free-shipping threshold, and courier integration strategy (Shiprocket, Delhivery, India Post).
5. Payment gateway integration choice (Razorpay, PayU, or both) and whether to introduce a Node.js + Express.js backend service alongside Supabase.
6. Staff Portal (`/staff/*`) rollout for the 5 defined roles (Product Manager, Order Manager, Inventory Manager, Customer Support, Delivery/Shipping Manager) and customer-initiated order cancellation rules.
7. GitHub repository remote URL (`git` CLI not yet installed on PATH) and hosting provider.
