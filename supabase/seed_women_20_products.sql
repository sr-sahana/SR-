-- =============================================================================
-- SR Clothing — 20 Women's Products Catalog Seed
-- Categories: Women Sarees (4), Women Kurtis (4), Women Jeans (4),
--             Women Shirts (4), Women Sportswear (4)
-- Paired with AI-generated Dark Editorial images in /public/catalog/.
-- =============================================================================

-- 1. Ensure Women Subcategories Exist
INSERT INTO public.categories (name, slug, department, parent_id, display_order, is_active)
SELECT v.name, v.slug, 'women', c.id, v.ord, true
FROM (VALUES
  ('Women Sarees', 'women-sarees', 4),
  ('Women Jeans', 'women-jeans', 5),
  ('Women Shirts', 'women-shirts', 6),
  ('Women Sportswear', 'women-sportswear', 7)
) AS v(name, slug, ord)
JOIN public.categories c ON c.slug = 'women'
ON CONFLICT (slug) DO NOTHING;

-- 2. Ensure Free Size (for Sarees) & Extended Luxury Colours Exist
INSERT INTO public.sizes (code, label, department, sort_order, is_active)
VALUES ('FREE', 'Free Size (Saree + Unstitched Blouse)', 'women', 10, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.colours (name, hex_code, sort_order, is_active) VALUES
  ('Crimson Velvet', '#7A1F2B', 7, true),
  ('Emerald Silk', '#164A3B', 8, true),
  ('Indigo Denim', '#2B3E5C', 9, true),
  ('Dusty Rose', '#B88488', 10, true),
  ('Olive Slate', '#4A5342', 11, true)
ON CONFLICT (name) DO NOTHING;

-- 3. Insert 20 Active Women's Products
INSERT INTO public.products (
  name, slug, base_sku, description, brand_line_id, category_id, department,
  fabric, fit, pattern, care_instructions, mrp_price, selling_price,
  is_featured, is_new_arrival, is_best_seller, status
)
SELECT
  v.name, v.slug, v.base_sku, v.description,
  bl.id, cat.id, 'women',
  v.fabric, v.fit, v.pattern, v.care_instructions,
  v.mrp_price, v.selling_price,
  v.is_featured, v.is_new_arrival, v.is_best_seller, 'active'
FROM (
  VALUES
    -- Women Sarees (4)
    (
      'Kanjeevaram Champagne Zari Silk Saree',
      'kanjeevaram-champagne-zari-silk-saree',
      'SR-WSR-101',
      'Handwoven Kanjeevaram mulberry silk saree bathed in warm champagne gold with traditional temple zari borders and a matching unstitched silk blouse piece.',
      'sr-signature', 'women-sarees',
      'Pure Mulberry Kanjeevaram Silk with Zari Weave', '6.3m Classic Drape (with Blouse Piece)', 'Heritage Temple Zari',
      'Dry clean only. Refold every 3 months and store in breathable muslin.',
      14999.00, 12499.00, true, true, true
    ),
    (
      'Banarasi Crimson Organza Saree',
      'banarasi-crimson-organza-saree',
      'SR-WSR-102',
      'Featherweight Banarasi silk organza saree in deep crimson velvet accented with antique gold floral zari motifs across the drape and pallu.',
      'sr-signature', 'women-sarees',
      'Handwoven Silk Organza with Antique Zari', '6.3m Fluid Drape (with Blouse Piece)', 'Banarasi Floral Booti',
      'Dry clean only. Cool steam press from reverse side.',
      11999.00, 9899.00, true, true, false
    ),
    (
      'Midnight Satin Pre-Draped Cocktail Saree',
      'midnight-satin-pre-draped-cocktail-saree',
      'SR-WSR-103',
      'Modern liquid cupro-satin pre-pleated cocktail saree in obsidian sheen designed for effortless two-minute evening draping.',
      'sr-signature', 'women-sarees',
      'Cupro Liquid Satin', 'Pre-Draped Contemporary Fit', 'Liquid Lustre Solid',
      'Dry clean only. Hang on padded hanger.',
      9499.00, 7999.00, true, false, true
    ),
    (
      'Emerald Chanderi Handloom Saree',
      'emerald-chanderi-handloom-saree',
      'SR-WSR-104',
      'Luminous emerald Chanderi silk-cotton handloom saree edged with muted champagne gold selvedge and sheer breathable texture.',
      'sr-signature', 'women-sarees',
      'Pure Chanderi Silk-Cotton', '6.3m Heritage Drape (with Blouse Piece)', 'Minimal Zari Border',
      'Dry clean recommended. Steam gently on low heat.',
      8499.00, 6999.00, false, true, false
    ),

    -- Women Kurtis / Kurtas (4)
    (
      'Obsidian Velvet Embroidered Anarkali Kurta',
      'obsidian-velvet-embroidered-anarkali-kurta',
      'SR-WKU-105',
      'Floor-grazing obsidian micro-silk velvet Anarkali kurta detailed with fine champagne zardozi embroidery at the neckline and sleeves.',
      'sr-signature', 'women-kurtis',
      'Micro-Silk Velvet with Mulmul Lining', 'Flared Anarkali Fit', 'Zardozi Neckline Motif',
      'Dry clean only. Do not iron directly on velvet pile.',
      5999.00, 4999.00, true, true, true
    ),
    (
      'Champagne Silk Straight Festive Kurta',
      'champagne-silk-straight-festive-kurta',
      'SR-WKU-106',
      'Tailored straight-cut tussar silk kurta in champagne gold finished with tonal resham threadwork and side slits.',
      'sr-signature', 'women-kurtis',
      'Tussar Silk Blend with Cotton Lining', 'Straight Tailored Fit', 'Tonal Resham Work',
      'Dry clean recommended.',
      4499.00, 3799.00, true, false, true
    ),
    (
      'Dusty Rose Chikankari Cotton Kurta',
      'dusty-rose-chikankari-cotton-kurta',
      'SR-WKU-107',
      'Breathable dusty rose mulmul cotton straight kurta featuring delicate Lucknowi-inspired floral embroidery for effortless daytime elegance.',
      'sr-essentials', 'women-kurtis',
      '100% Combed Mulmul Cotton', 'Relaxed Straight Fit', 'Floral Chikankari',
      'Gentle cold hand wash separately. Dry in shade.',
      3299.00, 2699.00, false, true, false
    ),
    (
      'Midnight Navy A-Line Linen Kurta',
      'midnight-navy-a-line-linen-kurta',
      'SR-WKU-108',
      'Minimalist midnight navy A-line kurta crafted from European flax linen-cotton with a crisp mandarin collar and mother-of-pearl buttons.',
      'sr-essentials', 'women-kurtis',
      'European Flax Linen-Cotton', 'A-Line Comfort Fit', 'Solid Slub Texture',
      'Machine wash cold gentle cycle. Warm steam iron.',
      3499.00, 2899.00, false, false, true
    ),

    -- Women Jeans (4)
    (
      'Noir High-Rise Sculpted Skinny Jeans',
      'noir-high-rise-sculpted-skinny-jeans',
      'SR-WJN-109',
      'Jet-black high-rise stretch denim engineered with high-recovery weave for a sculpted silhouette from waist to ankle.',
      'sr-essentials', 'women-jeans',
      '98% Organic Cotton, 2% Elastane Denim', 'High-Rise Skinny Fit', 'Deep Noir Rinse',
      'Machine wash cold inside out with similar darks.',
      3499.00, 2799.00, true, false, true
    ),
    (
      'Indigo Raw Selvedge Wide-Leg Jeans',
      'indigo-raw-selvedge-wide-leg-jeans',
      'SR-WJN-110',
      'Architectural wide-leg high-waisted jeans cut from 12.5 oz deep indigo cotton denim with clean tonal topstitching.',
      'sr-signature', 'women-jeans',
      '12.5 oz Ring-Spun Cotton Denim', 'High-Rise Wide-Leg Fit', 'Raw Indigo Finish',
      'Cold gentle wash inside out. Hang dry.',
      4299.00, 3599.00, true, true, false
    ),
    (
      'Charcoal Vintage Straight-Fit Jeans',
      'charcoal-vintage-straight-fit-jeans',
      'SR-WJN-111',
      'Washed charcoal rigid-cotton straight-leg jeans designed with a classic five-pocket cut and softly faded seams.',
      'sr-essentials', 'women-jeans',
      '100% Rigid Cotton Denim', 'Mid-to-High Straight Fit', 'Washed Charcoal',
      'Machine wash cold inside out. Tumble dry low.',
      3799.00, 3199.00, false, true, false
    ),
    (
      'Ivory Atelier Tailored Flared Jeans',
      'ivory-atelier-tailored-flared-jeans',
      'SR-WJN-112',
      'Warm ivory high-waisted flared denim trousers featuring pressed center creases and refined antique-brass hardware.',
      'sr-signature', 'women-jeans',
      '99% Cotton, 1% Lycra Twill Denim', 'High-Rise Flared Fit', 'Clean Ivory Twill',
      'Cold gentle wash with mild detergent.',
      3999.00, 3399.00, false, true, true
    ),

    -- Women Shirts (4)
    (
      'Ivory Mulberry Silk Sleeveless Blouse',
      'ivory-mulberry-silk-atelier-shirt',
      'SR-WSH-113',
      'Fluid warm ivory mulberry satin sleeveless blouse cut with a clean jewel neckline and relaxed drape for tailored day-to-evening layering.',
      'sr-signature', 'women-shirts',
      '100% Grade-6A Mulberry Satin Silk', 'Fluid Sleeveless Fit', 'Lustre Satin Solid',
      'Dry clean only or cool delicate hand wash.',
      4999.00, 4199.00, true, true, true
    ),
    (
      'Striped Cotton Poplin Oversized Shirt',
      'crisp-poplin-oversized-poise-shirt',
      'SR-WSH-114',
      'Charcoal-striped long-staple Egyptian cotton poplin shirt tailored with dropped shoulders, relaxed drape, and crisp buttoned cuffs.',
      'sr-essentials', 'women-shirts',
      '100% Egyptian Cotton Poplin', 'Oversized Relaxed Fit', 'Vertical Charcoal Stripe',
      'Machine wash cold. Warm iron while damp.',
      3199.00, 2599.00, false, false, true
    ),
    (
      'Onyx Satin Tie-Neck Evening Shirt',
      'onyx-satin-tie-neck-evening-shirt',
      'SR-WSH-115',
      'Lustrous obsidian cupro-satin blouse featuring a sculptural integrated neck tie and gathered bishop sleeves.',
      'sr-signature', 'women-shirts',
      'Cupro Silk-Touch Satin', 'Soft Draped Fit', 'Lustre Solid',
      'Dry clean recommended.',
      4299.00, 3499.00, true, true, false
    ),
    (
      'Olive Contrast-Tipped Polo Shirt',
      'olive-linen-resort-relaxed-shirt',
      'SR-WSH-116',
      'Earth olive breathable cotton-pique short-sleeve polo shirt featuring an open V-placket and crisp black-and-white contrast tipping on the collar and cuffs.',
      'sr-essentials', 'women-shirts',
      '100% Breathable Pique Cotton', 'Tailored Polo Fit', 'Contrast Tipped Solid',
      'Machine wash cold gentle cycle. Line dry.',
      3499.00, 2899.00, false, true, false
    ),

    -- Women Sportswear (4)
    (
      'Obsidian Sculpt Seamless Active Set',
      'obsidian-sculpt-seamless-active-set',
      'SR-WSP-117',
      'Two-piece high-support seamless activewear set pairing a sculpted studio bra with high-rise contour leggings.',
      'sr-essentials', 'women-sportswear',
      '78% Recycled Nylon, 22% Lycra', 'Second-Skin Compression Fit', 'Matte Ribbed Contour',
      'Machine wash cold. Do not use fabric softener.',
      3999.00, 3299.00, true, true, true
    ),
    (
      'Crimson Ribbed Sculpt Active Set',
      'champagne-trim-studio-zip-jacket',
      'SR-WSP-118',
      'Two-piece crimson ribbed seamless studio activewear set featuring a high-neck racer tank and squat-proof high-waist compression leggings.',
      'sr-signature', 'women-sportswear',
      'Seamless Ribbed Nylon-Spandex Knit', 'Contour Athletic Compression Fit', 'Ribbed Solid',
      'Machine wash cold gentle cycle. Hang dry.',
      4499.00, 3699.00, true, false, false
    ),
    (
      'Emerald Teal Seamless Active Set',
      'olive-compression-high-waist-leggings',
      'SR-WSP-119',
      'Sculpted emerald-teal performance seamless sports bra and high-waist compression leggings engineered for high-intensity studio and gym sessions.',
      'sr-essentials', 'women-sportswear',
      'Matte Peached Nylon-Spandex', 'High-Rise Compression Fit', 'Solid Matte Finish',
      'Machine wash cold. Lay flat to dry.',
      2999.00, 2399.00, false, true, true
    ),
    (
      'Midnight Seamless Tennis Skort Dress',
      'midnight-seamless-tennis-skort-dress',
      'SR-WSP-120',
      'Breathable midnight navy court dress with crisp ivory collar trim, micro-pleated skirt, and built-in supportive inner shorts.',
      'sr-signature', 'women-sportswear',
      'Moisture-Wicking Micro-Pique Stretch', 'Fitted Bodice / Pleated Skirt', 'Contrast Trim Solid',
      'Machine wash cold gentle cycle.',
      4299.00, 3599.00, false, true, false
    )
) AS v(
  name, slug, base_sku, description, brand_slug, cat_slug,
  fabric, fit, pattern, care_instructions, mrp_price, selling_price,
  is_featured, is_new_arrival, is_best_seller
)
JOIN public.brand_lines bl ON bl.slug = v.brand_slug
JOIN public.categories cat ON cat.slug = v.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- 4. Attach AI-Generated Primary Images (/catalog/womens-*.png)
INSERT INTO public.product_images (product_id, image_url, alt_text, is_primary, sort_order)
SELECT p.id, img.image_url, img.alt_text, true, 0
FROM (VALUES
  ('kanjeevaram-champagne-zari-silk-saree', '/catalog/womens-saree-kanjeevaram-gold.png', 'Kanjeevaram Champagne Zari Silk Saree editorial studio view'),
  ('banarasi-crimson-organza-saree', '/catalog/womens-saree-banarasi-crimson.png', 'Banarasi Crimson Organza Saree editorial studio view'),
  ('midnight-satin-pre-draped-cocktail-saree', '/catalog/womens-saree-midnight-satin.png', 'Midnight Satin Pre-Draped Cocktail Saree editorial view'),
  ('emerald-chanderi-handloom-saree', '/catalog/womens-saree-emerald-chanderi.png', 'Emerald Chanderi Handloom Saree editorial view'),

  ('obsidian-velvet-embroidered-anarkali-kurta', '/catalog/womens-kurta-obsidian-anarkali.png', 'Obsidian Velvet Embroidered Anarkali Kurta editorial view'),
  ('champagne-silk-straight-festive-kurta', '/catalog/womens-kurta-champagne-straight.png', 'Champagne Silk Straight Festive Kurta editorial view'),
  ('dusty-rose-chikankari-cotton-kurta', '/catalog/womens-kurta-rose-chikankari.png', 'Dusty Rose Chikankari Cotton Kurta editorial view'),
  ('midnight-navy-a-line-linen-kurta', '/catalog/womens-kurta-navy-linen.png', 'Midnight Navy A-Line Linen Kurta editorial view'),

  ('noir-high-rise-sculpted-skinny-jeans', '/catalog/womens-jeans-noir-skinny.png', 'Noir High-Rise Sculpted Skinny Jeans editorial view'),
  ('indigo-raw-selvedge-wide-leg-jeans', '/catalog/womens-jeans-indigo-wide.png', 'Indigo Raw Selvedge Wide-Leg Jeans editorial view'),
  ('charcoal-vintage-straight-fit-jeans', '/catalog/womens-jeans-charcoal-straight.png', 'Charcoal Vintage Straight-Fit Jeans editorial view'),
  ('ivory-atelier-tailored-flared-jeans', '/catalog/womens-jeans-ivory-flared.png', 'Ivory Atelier Tailored Flared Jeans editorial view'),

  ('ivory-mulberry-silk-atelier-shirt', '/catalog/womens-shirt-ivory-silk.png', 'Ivory Mulberry Silk Sleeveless Blouse editorial studio view'),
  ('crisp-poplin-oversized-poise-shirt', '/catalog/womens-shirt-white-poplin.jpg', 'Striped Cotton Poplin Oversized Shirt editorial studio view'),
  ('onyx-satin-tie-neck-evening-shirt', '/catalog/womens-shirt-onyx-satin.png', 'Onyx Satin Tie-Neck Evening Shirt editorial studio view'),
  ('olive-linen-resort-relaxed-shirt', '/catalog/womens-shirt-olive-linen.jpg', 'Olive Contrast-Tipped Polo Shirt editorial studio view'),

  ('obsidian-sculpt-seamless-active-set', '/catalog/womens-sportswear-obsidian-set.png', 'Obsidian Sculpt Seamless Active Set editorial studio view'),
  ('champagne-trim-studio-zip-jacket', '/catalog/womens-sportswear-crimson-set.png', 'Crimson Ribbed Sculpt Active Set editorial studio view'),
  ('olive-compression-high-waist-leggings', '/catalog/womens-sportswear-teal-set.png', 'Emerald Teal Seamless Active Set editorial studio view'),
  ('midnight-seamless-tennis-skort-dress', '/catalog/womens-sportswear-tennis-dress.png', 'Midnight Seamless Tennis Skort Dress editorial view')
) AS img(slug, image_url, alt_text)
JOIN public.products p ON p.slug = img.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);

-- 5. Generate Variants (Size x Colour SKUs)
INSERT INTO public.product_variants (
  product_id, size_id, colour_id, sku, stock_quantity, low_stock_threshold, is_active
)
SELECT
  p.id, s.id, c.id,
  p.base_sku || '-' || s.code || '-' || v.col_code,
  v.stock_qty, 4, true
FROM (VALUES
  -- Sarees
  ('kanjeevaram-champagne-zari-silk-saree', 'FREE', 'Champagne Gold', 'GLD', 8),
  ('kanjeevaram-champagne-zari-silk-saree', 'FREE', 'Crimson Velvet', 'CRM', 5),
  ('banarasi-crimson-organza-saree', 'FREE', 'Crimson Velvet', 'CRM', 7),
  ('banarasi-crimson-organza-saree', 'FREE', 'Warm Ivory', 'IVR', 6),
  ('midnight-satin-pre-draped-cocktail-saree', 'S', 'Onyx Black', 'ONY', 10),
  ('midnight-satin-pre-draped-cocktail-saree', 'M', 'Onyx Black', 'ONY', 12),
  ('midnight-satin-pre-draped-cocktail-saree', 'L', 'Midnight Navy', 'NVY', 8),
  ('emerald-chanderi-handloom-saree', 'FREE', 'Emerald Silk', 'EMR', 9),
  ('emerald-chanderi-handloom-saree', 'FREE', 'Champagne Gold', 'GLD', 6),

  -- Kurtas
  ('obsidian-velvet-embroidered-anarkali-kurta', 'XS', 'Onyx Black', 'ONY', 8),
  ('obsidian-velvet-embroidered-anarkali-kurta', 'S', 'Onyx Black', 'ONY', 14),
  ('obsidian-velvet-embroidered-anarkali-kurta', 'M', 'Onyx Black', 'ONY', 15),
  ('obsidian-velvet-embroidered-anarkali-kurta', 'L', 'Crimson Velvet', 'CRM', 9),
  ('champagne-silk-straight-festive-kurta', 'S', 'Champagne Gold', 'GLD', 12),
  ('champagne-silk-straight-festive-kurta', 'M', 'Champagne Gold', 'GLD', 16),
  ('champagne-silk-straight-festive-kurta', 'L', 'Warm Ivory', 'IVR', 10),
  ('dusty-rose-chikankari-cotton-kurta', 'XS', 'Dusty Rose', 'ROS', 10),
  ('dusty-rose-chikankari-cotton-kurta', 'S', 'Dusty Rose', 'ROS', 18),
  ('dusty-rose-chikankari-cotton-kurta', 'M', 'Dusty Rose', 'ROS', 16),
  ('dusty-rose-chikankari-cotton-kurta', 'L', 'Warm Ivory', 'IVR', 11),
  ('midnight-navy-a-line-linen-kurta', 'S', 'Midnight Navy', 'NVY', 14),
  ('midnight-navy-a-line-linen-kurta', 'M', 'Midnight Navy', 'NVY', 18),
  ('midnight-navy-a-line-linen-kurta', 'L', 'Charcoal', 'CHR', 10),

  -- Jeans
  ('noir-high-rise-sculpted-skinny-jeans', 'XS', 'Onyx Black', 'ONY', 14),
  ('noir-high-rise-sculpted-skinny-jeans', 'S', 'Onyx Black', 'ONY', 20),
  ('noir-high-rise-sculpted-skinny-jeans', 'M', 'Onyx Black', 'ONY', 22),
  ('noir-high-rise-sculpted-skinny-jeans', 'L', 'Charcoal', 'CHR', 12),
  ('indigo-raw-selvedge-wide-leg-jeans', 'XS', 'Indigo Denim', 'IND', 10),
  ('indigo-raw-selvedge-wide-leg-jeans', 'S', 'Indigo Denim', 'IND', 16),
  ('indigo-raw-selvedge-wide-leg-jeans', 'M', 'Indigo Denim', 'IND', 15),
  ('indigo-raw-selvedge-wide-leg-jeans', 'L', 'Midnight Navy', 'NVY', 9),
  ('charcoal-vintage-straight-fit-jeans', 'S', 'Charcoal', 'CHR', 14),
  ('charcoal-vintage-straight-fit-jeans', 'M', 'Charcoal', 'CHR', 18),
  ('charcoal-vintage-straight-fit-jeans', 'L', 'Onyx Black', 'ONY', 12),
  ('ivory-atelier-tailored-flared-jeans', 'XS', 'Warm Ivory', 'IVR', 9),
  ('ivory-atelier-tailored-flared-jeans', 'S', 'Warm Ivory', 'IVR', 14),
  ('ivory-atelier-tailored-flared-jeans', 'M', 'Pure White', 'WHT', 11),

  -- Shirts
  ('ivory-mulberry-silk-atelier-shirt', 'XS', 'Warm Ivory', 'IVR', 9),
  ('ivory-mulberry-silk-atelier-shirt', 'S', 'Warm Ivory', 'IVR', 15),
  ('ivory-mulberry-silk-atelier-shirt', 'M', 'Pure White', 'WHT', 14),
  ('ivory-mulberry-silk-atelier-shirt', 'L', 'Warm Ivory', 'IVR', 8),
  ('crisp-poplin-oversized-poise-shirt', 'S', 'Pure White', 'WHT', 18),
  ('crisp-poplin-oversized-poise-shirt', 'M', 'Pure White', 'WHT', 20),
  ('crisp-poplin-oversized-poise-shirt', 'L', 'Midnight Navy', 'NVY', 12),
  ('onyx-satin-tie-neck-evening-shirt', 'XS', 'Onyx Black', 'ONY', 10),
  ('onyx-satin-tie-neck-evening-shirt', 'S', 'Onyx Black', 'ONY', 16),
  ('onyx-satin-tie-neck-evening-shirt', 'M', 'Champagne Gold', 'GLD', 11),
  ('olive-linen-resort-relaxed-shirt', 'S', 'Olive Slate', 'OLV', 14),
  ('olive-linen-resort-relaxed-shirt', 'M', 'Olive Slate', 'OLV', 16),
  ('olive-linen-resort-relaxed-shirt', 'L', 'Warm Ivory', 'IVR', 10),

  -- Sportswear
  ('obsidian-sculpt-seamless-active-set', 'XS', 'Onyx Black', 'ONY', 15),
  ('obsidian-sculpt-seamless-active-set', 'S', 'Onyx Black', 'ONY', 22),
  ('obsidian-sculpt-seamless-active-set', 'M', 'Onyx Black', 'ONY', 20),
  ('obsidian-sculpt-seamless-active-set', 'L', 'Charcoal', 'CHR', 14),
  ('champagne-trim-studio-zip-jacket', 'S', 'Onyx Black', 'ONY', 12),
  ('champagne-trim-studio-zip-jacket', 'M', 'Onyx Black', 'ONY', 16),
  ('champagne-trim-studio-zip-jacket', 'L', 'Champagne Gold', 'GLD', 9),
  ('olive-compression-high-waist-leggings', 'XS', 'Olive Slate', 'OLV', 14),
  ('olive-compression-high-waist-leggings', 'S', 'Olive Slate', 'OLV', 20),
  ('olive-compression-high-waist-leggings', 'M', 'Onyx Black', 'ONY', 18),
  ('midnight-seamless-tennis-skort-dress', 'XS', 'Midnight Navy', 'NVY', 10),
  ('midnight-seamless-tennis-skort-dress', 'S', 'Midnight Navy', 'NVY', 14),
  ('midnight-seamless-tennis-skort-dress', 'M', 'Warm Ivory', 'IVR', 11)
) AS v(slug, size_code, colour_name, col_code, stock_qty)
JOIN public.products p ON p.slug = v.slug
JOIN public.sizes s ON s.code = v.size_code
JOIN public.colours c ON c.name = v.colour_name
ON CONFLICT (product_id, size_id, colour_id) DO NOTHING;

-- 6. Record Initial Stock Movements
INSERT INTO public.inventory_movements (
  variant_id, movement_type, quantity_change, previous_stock, new_stock, reason
)
SELECT
  pv.id, 'initial_stock', pv.stock_quantity, 0, pv.stock_quantity,
  'Initial women collection catalog seed (20 products)'
FROM public.product_variants pv
WHERE NOT EXISTS (
  SELECT 1 FROM public.inventory_movements im WHERE im.variant_id = pv.id
);
