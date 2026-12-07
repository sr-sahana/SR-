-- =============================================================================
-- SR Clothing — Curated Product Catalog Seed (Men, Women & Kids)
-- =============================================================================
-- Idempotent seed script using the existing categories, brand_lines, sizes,
-- and colours deployed in Supabase, paired with local Dark Editorial photos in
-- /public/catalog/.
-- Run manually in Supabase Dashboard -> SQL Editor -> New query.
-- =============================================================================

-- 1. Insert 6 curated active products across Men, Women, and Kids
INSERT INTO public.products (
  name, slug, base_sku, description, brand_line_id, category_id, department,
  fabric, fit, pattern, care_instructions, mrp_price, selling_price,
  is_featured, is_new_arrival, is_best_seller, status
)
SELECT
  v.name,
  v.slug,
  v.base_sku,
  v.description,
  bl.id,
  cat.id,
  v.department,
  v.fabric,
  v.fit,
  v.pattern,
  v.care_instructions,
  v.mrp_price,
  v.selling_price,
  v.is_featured,
  v.is_new_arrival,
  v.is_best_seller,
  'active'
FROM (
  VALUES
    (
      'Onyx Silk-Blend Tailored Shirt',
      'onyx-silk-blend-tailored-shirt',
      'SR-MSH-001',
      'Cut in a breathable mulberry silk-cotton twill with concealed placket and mother-of-pearl buttons for evening and boardroom tailoring.',
      'sr-signature',
      'men-shirts',
      'men',
      '65% Cotton, 35% Mulberry Silk',
      'Tailored Slim Fit',
      'Solid Matte Sheen',
      'Dry clean recommended or cold gentle hand wash.',
      4499.00, 3699.00, true, true, true
    ),
    (
      'Midnight Supima Crew Tee',
      'midnight-supima-crew-tee',
      'SR-MTS-002',
      'Heavyweight 240 GSM combed Supima cotton jersey with high-density ribbed collar and clean architectural drape.',
      'sr-essentials',
      'men-t-shirts',
      'men',
      '100% Extra-Long Staple Supima Cotton',
      'Relaxed Structured Fit',
      'Solid',
      'Machine wash cold inside out. Lay flat to dry.',
      2199.00, 1799.00, true, true, false
    ),
    (
      'Charcoal Double-Pleated Wool Trousers',
      'charcoal-double-pleated-wool-trousers',
      'SR-MTR-003',
      'Double-pleated tailored trousers crafted from fine Italian-finish wool blend with side adjusters and clean tapered leg.',
      'sr-signature',
      'men-trousers',
      'men',
      '70% Virgin Wool, 30% Viscose',
      'High-Rise Tapered',
      'Micro-Twill Solid',
      'Dry clean only. Steam press on low heat.',
      5499.00, 4599.00, true, false, true
    ),
    (
      'Obsidian Draped Satin Midi Dress',
      'obsidian-draped-satin-midi-dress',
      'SR-WDR-004',
      'Fluid bias-cut satin midi dress accented with a removable champagne-buckled waist belt and bias-draped neckline.',
      'sr-signature',
      'women-dresses',
      'women',
      'Cupro Silk-Touch Satin',
      'Bias Fluid Fit',
      'Lustre Solid',
      'Dry clean only. Cool steam from reverse side.',
      6299.00, 5299.00, true, true, true
    ),
    (
      'Ivory Zari Chanderi Silk Kurti',
      'ivory-zari-chanderi-silk-kurti',
      'SR-WKU-005',
      'Warm ivory Chanderi silk straight kurti hand-finished with muted champagne zari embroidery along the neckline and cuffs.',
      'sr-signature',
      'women-kurtis',
      'women',
      'Pure Chanderi Silk-Cotton with Mulmul Lining',
      'Straight Tailored Fit',
      'Artisanal Zari Motif',
      'Dry clean only. Store wrapped in breathable muslin.',
      4899.00, 4199.00, true, false, true
    ),
    (
      'Ivory Heritage Linen Festive Set',
      'ivory-heritage-linen-festive-set',
      'SR-KDS-006',
      'Two-piece junior occasion ensemble pairing a soft mandarin-collar European linen kurta shirt with tailored ivory trousers.',
      'sr-essentials',
      'kids-essentials',
      'kids',
      '100% Soft-Washed European Linen',
      'Comfort Regular Fit',
      'Textured Slub Solid',
      'Gentle cold machine wash. Warm steam iron.',
      2999.00, 2499.00, true, true, false
    )
) AS v(
  name, slug, base_sku, description, brand_slug, cat_slug, department,
  fabric, fit, pattern, care_instructions, mrp_price, selling_price,
  is_featured, is_new_arrival, is_best_seller
)
JOIN public.brand_lines bl ON bl.slug = v.brand_slug
JOIN public.categories cat ON cat.slug = v.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- 2. Attach Primary Catalog Images (/catalog/*.jpg)
INSERT INTO public.product_images (product_id, image_url, alt_text, is_primary, sort_order)
SELECT p.id, img.image_url, img.alt_text, true, 0
FROM (VALUES
  ('onyx-silk-blend-tailored-shirt', '/catalog/mens-silk-shirt.jpg', 'Onyx Silk-Blend Tailored Shirt studio front view'),
  ('midnight-supima-crew-tee', '/catalog/mens-pima-tee.jpg', 'Midnight Supima Crew Tee studio front view'),
  ('charcoal-double-pleated-wool-trousers', '/catalog/mens-wool-trousers.jpg', 'Charcoal Double-Pleated Wool Trousers editorial view'),
  ('obsidian-draped-satin-midi-dress', '/catalog/womens-obsidian-dress.jpg', 'Obsidian Draped Satin Midi Dress editorial view'),
  ('ivory-zari-chanderi-silk-kurti', '/catalog/womens-ivory-kurti.jpg', 'Ivory Zari Chanderi Silk Kurti editorial view'),
  ('ivory-heritage-linen-festive-set', '/catalog/kids-heritage-set.jpg', 'Ivory Heritage Linen Festive Set editorial view')
) AS img(slug, image_url, alt_text)
JOIN public.products p ON p.slug = img.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);

-- 3. Generate Active Size x Colour SKUs with Stock Levels
INSERT INTO public.product_variants (
  product_id, size_id, colour_id, sku, stock_quantity, low_stock_threshold, is_active
)
SELECT
  p.id,
  s.id,
  c.id,
  p.base_sku || '-' || s.code || '-' || UPPER(REPLACE(LEFT(c.name, 3), ' ', '')),
  v.stock_qty,
  4,
  true
FROM (VALUES
  ('onyx-silk-blend-tailored-shirt', 'S', 'Onyx Black', 12),
  ('onyx-silk-blend-tailored-shirt', 'M', 'Onyx Black', 18),
  ('onyx-silk-blend-tailored-shirt', 'L', 'Onyx Black', 15),
  ('onyx-silk-blend-tailored-shirt', 'XL', 'Onyx Black', 9),
  ('onyx-silk-blend-tailored-shirt', 'M', 'Charcoal', 10),
  ('onyx-silk-blend-tailored-shirt', 'L', 'Charcoal', 8),

  ('midnight-supima-crew-tee', 'S', 'Midnight Navy', 20),
  ('midnight-supima-crew-tee', 'M', 'Midnight Navy', 25),
  ('midnight-supima-crew-tee', 'L', 'Midnight Navy', 22),
  ('midnight-supima-crew-tee', 'XL', 'Midnight Navy', 14),
  ('midnight-supima-crew-tee', 'M', 'Onyx Black', 16),

  ('charcoal-double-pleated-wool-trousers', 'S', 'Charcoal', 8),
  ('charcoal-double-pleated-wool-trousers', 'M', 'Charcoal', 14),
  ('charcoal-double-pleated-wool-trousers', 'L', 'Charcoal', 11),
  ('charcoal-double-pleated-wool-trousers', 'XL', 'Onyx Black', 3),

  ('obsidian-draped-satin-midi-dress', 'XS', 'Onyx Black', 7),
  ('obsidian-draped-satin-midi-dress', 'S', 'Onyx Black', 12),
  ('obsidian-draped-satin-midi-dress', 'M', 'Onyx Black', 10),
  ('obsidian-draped-satin-midi-dress', 'L', 'Midnight Navy', 6),

  ('ivory-zari-chanderi-silk-kurti', 'XS', 'Warm Ivory', 9),
  ('ivory-zari-chanderi-silk-kurti', 'S', 'Warm Ivory', 15),
  ('ivory-zari-chanderi-silk-kurti', 'M', 'Warm Ivory', 14),
  ('ivory-zari-chanderi-silk-kurti', 'L', 'Champagne Gold', 7),

  ('ivory-heritage-linen-festive-set', '4Y', 'Warm Ivory', 11),
  ('ivory-heritage-linen-festive-set', '6Y', 'Warm Ivory', 14),
  ('ivory-heritage-linen-festive-set', '8Y', 'Warm Ivory', 9),
  ('ivory-heritage-linen-festive-set', '6Y', 'Pure White', 3)
) AS v(slug, size_code, colour_name, stock_qty)
JOIN public.products p ON p.slug = v.slug
JOIN public.sizes s ON s.code = v.size_code
JOIN public.colours c ON c.name = v.colour_name
ON CONFLICT (product_id, size_id, colour_id) DO NOTHING;

-- 4. Record Initial Inventory Movements for Seeded Variants
INSERT INTO public.inventory_movements (
  variant_id, movement_type, quantity_change, previous_stock, new_stock, reason
)
SELECT
  pv.id,
  'initial_stock',
  pv.stock_quantity,
  0,
  pv.stock_quantity,
  'Initial curated catalog stock entry'
FROM public.product_variants pv
WHERE NOT EXISTS (
  SELECT 1 FROM public.inventory_movements im WHERE im.variant_id = pv.id
);

-- Verify inserted catalog counts
SELECT
  (SELECT count(*) FROM public.products WHERE status = 'active') AS active_products,
  (SELECT count(*) FROM public.product_variants WHERE is_active = true) AS active_variants,
  (SELECT count(*) FROM public.product_images) AS product_images;
