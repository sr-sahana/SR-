import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabaseAdmin } from '../src/lib/supabaseAdmin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

if (!supabaseAdmin) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in server/.env');
}
const sb = supabaseAdmin;

const NEW_CATEGORIES = [
  { name: 'Women Sarees', slug: 'women-sarees', display_order: 4 },
  { name: 'Women Jeans', slug: 'women-jeans', display_order: 5 },
  { name: 'Women Shirts', slug: 'women-shirts', display_order: 6 },
  { name: 'Women Sportswear', slug: 'women-sportswear', display_order: 7 },
];

const NEW_COLOURS = [
  { name: 'Crimson Velvet', hex_code: '#7A1F2B', sort_order: 7 },
  { name: 'Emerald Silk', hex_code: '#164A3B', sort_order: 8 },
  { name: 'Indigo Denim', hex_code: '#2B3E5C', sort_order: 9 },
  { name: 'Dusty Rose', hex_code: '#B88488', sort_order: 10 },
  { name: 'Olive Slate', hex_code: '#4A5342', sort_order: 11 },
];

const PRODUCTS = [
  {
    name: 'Kanjeevaram Champagne Zari Silk Saree',
    slug: 'kanjeevaram-champagne-zari-silk-saree',
    base_sku: 'SR-WSR-101',
    description: 'Handwoven Kanjeevaram mulberry silk saree bathed in warm champagne gold with intricate temple zari borders, paired with an embroidered full-sleeve silk blouse piece.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-sarees',
    fabric: 'Pure Mulberry Kanjeevaram Silk with Zari Weave',
    fit: '6.3m Classic Drape (with Blouse Piece)',
    pattern: 'Heritage Temple Zari',
    care_instructions: 'Dry clean only. Refold every 3 months and store in breathable muslin.',
    mrp_price: 14999,
    selling_price: 12499,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: true,
    imageBase: 'womens-saree-kanjeevaram-gold',
    variants: [
      { size: 'FREE', colour: 'Champagne Gold', colCode: 'GLD', stock: 8 },
      { size: 'FREE', colour: 'Crimson Velvet', colCode: 'CRM', stock: 5 },
    ],
  },
  {
    name: 'Banarasi Crimson Organza Saree',
    slug: 'banarasi-crimson-organza-saree',
    base_sku: 'SR-WSR-102',
    description: 'Featherweight Banarasi silk organza saree in deep crimson velvet accented with antique gold floral zari motifs across the drape and pallu.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-sarees',
    fabric: 'Handwoven Silk Organza with Antique Zari',
    fit: '6.3m Fluid Drape (with Blouse Piece)',
    pattern: 'Banarasi Floral Booti',
    care_instructions: 'Dry clean only. Cool steam press from reverse side.',
    mrp_price: 11999,
    selling_price: 9899,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-saree-banarasi-crimson',
    variants: [
      { size: 'FREE', colour: 'Crimson Velvet', colCode: 'CRM', stock: 7 },
      { size: 'FREE', colour: 'Warm Ivory', colCode: 'IVR', stock: 6 },
    ],
  },
  {
    name: 'Midnight Satin Pre-Draped Cocktail Saree',
    slug: 'midnight-satin-pre-draped-cocktail-saree',
    base_sku: 'SR-WSR-103',
    description: 'Modern obsidian-to-midnight ombre liquid cupro-satin pre-pleated cocktail saree paired with a sculpted asymmetric cut-out sleeveless blouse.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-sarees',
    fabric: 'Cupro Liquid Satin',
    fit: 'Pre-Draped Contemporary Fit',
    pattern: 'Liquid Lustre Solid',
    care_instructions: 'Dry clean only. Hang on padded hanger.',
    mrp_price: 9499,
    selling_price: 7999,
    is_featured: true,
    is_new_arrival: false,
    is_best_seller: true,
    imageBase: 'womens-saree-midnight-satin',
    variants: [
      { size: 'S', colour: 'Onyx Black', colCode: 'ONY', stock: 10 },
      { size: 'M', colour: 'Onyx Black', colCode: 'ONY', stock: 12 },
      { size: 'L', colour: 'Midnight Navy', colCode: 'NVY', stock: 8 },
    ],
  },
  {
    name: 'Emerald Chanderi Handloom Saree',
    slug: 'emerald-chanderi-handloom-saree',
    base_sku: 'SR-WSR-104',
    description: 'Luminous emerald Chanderi silk-cotton handloom saree edged with muted champagne gold selvedge and sheer breathable texture.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-sarees',
    fabric: 'Pure Chanderi Silk-Cotton',
    fit: '6.3m Heritage Drape (with Blouse Piece)',
    pattern: 'Minimal Zari Border',
    care_instructions: 'Dry clean recommended. Steam gently on low heat.',
    mrp_price: 8499,
    selling_price: 6999,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-saree-emerald-chanderi',
    variants: [
      { size: 'FREE', colour: 'Emerald Silk', colCode: 'EMR', stock: 9 },
      { size: 'FREE', colour: 'Champagne Gold', colCode: 'GLD', stock: 6 },
    ],
  },
  {
    name: 'Obsidian Velvet Embroidered Anarkali Kurta',
    slug: 'obsidian-velvet-embroidered-anarkali-kurta',
    base_sku: 'SR-WKU-105',
    description: 'Floor-grazing obsidian micro-silk velvet Anarkali kurta detailed with fine champagne zardozi embroidery at the neckline and sleeves.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-kurtis',
    fabric: 'Micro-Silk Velvet with Mulmul Lining',
    fit: 'Flared Anarkali Fit',
    pattern: 'Zardozi Neckline Motif',
    care_instructions: 'Dry clean only. Do not iron directly on velvet pile.',
    mrp_price: 5999,
    selling_price: 4999,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: true,
    imageBase: 'womens-kurta-obsidian-anarkali',
    variants: [
      { size: 'XS', colour: 'Onyx Black', colCode: 'ONY', stock: 8 },
      { size: 'S', colour: 'Onyx Black', colCode: 'ONY', stock: 14 },
      { size: 'M', colour: 'Onyx Black', colCode: 'ONY', stock: 15 },
      { size: 'L', colour: 'Crimson Velvet', colCode: 'CRM', stock: 9 },
    ],
  },
  {
    name: 'Champagne Silk Straight Festive Kurta',
    slug: 'champagne-silk-straight-festive-kurta',
    base_sku: 'SR-WKU-106',
    description: 'Tailored straight-cut tussar silk kurta in champagne gold finished with tonal resham threadwork and side slits.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-kurtis',
    fabric: 'Tussar Silk Blend with Cotton Lining',
    fit: 'Straight Tailored Fit',
    pattern: 'Tonal Resham Work',
    care_instructions: 'Dry clean recommended.',
    mrp_price: 4499,
    selling_price: 3799,
    is_featured: true,
    is_new_arrival: false,
    is_best_seller: true,
    imageBase: 'womens-kurta-champagne-straight',
    variants: [
      { size: 'S', colour: 'Champagne Gold', colCode: 'GLD', stock: 12 },
      { size: 'M', colour: 'Champagne Gold', colCode: 'GLD', stock: 16 },
      { size: 'L', colour: 'Warm Ivory', colCode: 'IVR', stock: 10 },
    ],
  },
  {
    name: 'Dusty Rose Chikankari Cotton Kurta',
    slug: 'dusty-rose-chikankari-cotton-kurta',
    base_sku: 'SR-WKU-107',
    description: 'Breathable dusty rose mulmul cotton straight kurta featuring delicate Lucknowi-inspired floral embroidery for effortless daytime elegance.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-kurtis',
    fabric: '100% Combed Mulmul Cotton',
    fit: 'Relaxed Straight Fit',
    pattern: 'Floral Chikankari',
    care_instructions: 'Gentle cold hand wash separately. Dry in shade.',
    mrp_price: 3299,
    selling_price: 2699,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-kurta-rose-chikankari',
    variants: [
      { size: 'XS', colour: 'Dusty Rose', colCode: 'ROS', stock: 10 },
      { size: 'S', colour: 'Dusty Rose', colCode: 'ROS', stock: 18 },
      { size: 'M', colour: 'Dusty Rose', colCode: 'ROS', stock: 16 },
      { size: 'L', colour: 'Warm Ivory', colCode: 'IVR', stock: 11 },
    ],
  },
  {
    name: 'Midnight Navy A-Line Linen Kurta',
    slug: 'midnight-navy-a-line-linen-kurta',
    base_sku: 'SR-WKU-108',
    description: 'Minimalist midnight navy A-line kurta crafted from European flax linen-cotton with a crisp mandarin collar and mother-of-pearl buttons.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-kurtis',
    fabric: 'European Flax Linen-Cotton',
    fit: 'A-Line Comfort Fit',
    pattern: 'Solid Slub Texture',
    care_instructions: 'Machine wash cold gentle cycle. Warm steam iron.',
    mrp_price: 3499,
    selling_price: 2899,
    is_featured: false,
    is_new_arrival: false,
    is_best_seller: true,
    imageBase: 'womens-kurta-navy-linen',
    variants: [
      { size: 'S', colour: 'Midnight Navy', colCode: 'NVY', stock: 14 },
      { size: 'M', colour: 'Midnight Navy', colCode: 'NVY', stock: 18 },
      { size: 'L', colour: 'Charcoal', colCode: 'CHR', stock: 10 },
    ],
  },
  {
    name: 'Noir High-Rise Sculpted Skinny Jeans',
    slug: 'noir-high-rise-sculpted-skinny-jeans',
    base_sku: 'SR-WJN-109',
    description: 'Jet-black high-rise stretch denim engineered with high-recovery weave for a sculpted silhouette from waist to ankle.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-jeans',
    fabric: '98% Organic Cotton, 2% Elastane Denim',
    fit: 'High-Rise Skinny Fit',
    pattern: 'Deep Noir Rinse',
    care_instructions: 'Machine wash cold inside out with similar darks.',
    mrp_price: 3499,
    selling_price: 2799,
    is_featured: true,
    is_new_arrival: false,
    is_best_seller: true,
    imageBase: 'womens-jeans-noir-skinny',
    variants: [
      { size: 'XS', colour: 'Onyx Black', colCode: 'ONY', stock: 14 },
      { size: 'S', colour: 'Onyx Black', colCode: 'ONY', stock: 20 },
      { size: 'M', colour: 'Onyx Black', colCode: 'ONY', stock: 22 },
      { size: 'L', colour: 'Charcoal', colCode: 'CHR', stock: 12 },
    ],
  },
  {
    name: 'Indigo Raw Selvedge Wide-Leg Jeans',
    slug: 'indigo-raw-selvedge-wide-leg-jeans',
    base_sku: 'SR-WJN-110',
    description: 'Architectural wide-leg high-waisted jeans cut from 12.5 oz deep indigo cotton denim with clean tonal topstitching.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-jeans',
    fabric: '12.5 oz Ring-Spun Cotton Denim',
    fit: 'High-Rise Wide-Leg Fit',
    pattern: 'Raw Indigo Finish',
    care_instructions: 'Cold gentle wash inside out. Hang dry.',
    mrp_price: 4299,
    selling_price: 3599,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-jeans-indigo-wide',
    variants: [
      { size: 'XS', colour: 'Indigo Denim', colCode: 'IND', stock: 10 },
      { size: 'S', colour: 'Indigo Denim', colCode: 'IND', stock: 16 },
      { size: 'M', colour: 'Indigo Denim', colCode: 'IND', stock: 15 },
      { size: 'L', colour: 'Midnight Navy', colCode: 'NVY', stock: 9 },
    ],
  },
  {
    name: 'Charcoal Vintage Straight-Fit Jeans',
    slug: 'charcoal-vintage-straight-fit-jeans',
    base_sku: 'SR-WJN-111',
    description: 'Washed charcoal rigid-cotton straight-leg jeans designed with a classic five-pocket cut and softly faded seams.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-jeans',
    fabric: '100% Rigid Cotton Denim',
    fit: 'Mid-to-High Straight Fit',
    pattern: 'Washed Charcoal',
    care_instructions: 'Machine wash cold inside out. Tumble dry low.',
    mrp_price: 3799,
    selling_price: 3199,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-jeans-charcoal-straight',
    variants: [
      { size: 'S', colour: 'Charcoal', colCode: 'CHR', stock: 14 },
      { size: 'M', colour: 'Charcoal', colCode: 'CHR', stock: 18 },
      { size: 'L', colour: 'Onyx Black', colCode: 'ONY', stock: 12 },
    ],
  },
  {
    name: 'Ivory Atelier Tailored Flared Jeans',
    slug: 'ivory-atelier-tailored-flared-jeans',
    base_sku: 'SR-WJN-112',
    description: 'Warm ivory high-waisted flared denim trousers featuring pressed center creases and refined antique-brass hardware.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-jeans',
    fabric: '99% Cotton, 1% Lycra Twill Denim',
    fit: 'High-Rise Flared Fit',
    pattern: 'Clean Ivory Twill',
    care_instructions: 'Cold gentle wash with mild detergent.',
    mrp_price: 3999,
    selling_price: 3399,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: true,
    imageBase: 'womens-jeans-ivory-flared',
    variants: [
      { size: 'XS', colour: 'Warm Ivory', colCode: 'IVR', stock: 9 },
      { size: 'S', colour: 'Warm Ivory', colCode: 'IVR', stock: 14 },
      { size: 'M', colour: 'Pure White', colCode: 'WHT', stock: 11 },
    ],
  },
  {
    name: 'Ivory Mulberry Silk Sleeveless Blouse',
    slug: 'ivory-mulberry-silk-atelier-shirt',
    base_sku: 'SR-WSH-113',
    description: 'Fluid warm ivory mulberry satin sleeveless blouse cut with a clean jewel neckline and relaxed drape for tailored day-to-evening layering.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-shirts',
    fabric: '100% Grade-6A Mulberry Satin Silk',
    fit: 'Fluid Sleeveless Fit',
    pattern: 'Lustre Satin Solid',
    care_instructions: 'Dry clean only or cool delicate hand wash.',
    mrp_price: 4999,
    selling_price: 4199,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: true,
    imageBase: 'womens-shirt-ivory-silk',
    variants: [
      { size: 'XS', colour: 'Warm Ivory', colCode: 'IVR', stock: 9 },
      { size: 'S', colour: 'Warm Ivory', colCode: 'IVR', stock: 15 },
      { size: 'M', colour: 'Pure White', colCode: 'WHT', stock: 14 },
      { size: 'L', colour: 'Warm Ivory', colCode: 'IVR', stock: 8 },
    ],
  },
  {
    name: 'Striped Cotton Poplin Oversized Shirt',
    slug: 'crisp-poplin-oversized-poise-shirt',
    base_sku: 'SR-WSH-114',
    description: 'Charcoal-striped long-staple Egyptian cotton poplin shirt tailored with dropped shoulders, relaxed drape, and crisp buttoned cuffs.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-shirts',
    fabric: '100% Egyptian Cotton Poplin',
    fit: 'Oversized Relaxed Fit',
    pattern: 'Vertical Charcoal Stripe',
    care_instructions: 'Machine wash cold. Warm iron while damp.',
    mrp_price: 3199,
    selling_price: 2599,
    is_featured: false,
    is_new_arrival: false,
    is_best_seller: true,
    imageBase: 'womens-shirt-white-poplin',
    variants: [
      { size: 'S', colour: 'Pure White', colCode: 'WHT', stock: 18 },
      { size: 'M', colour: 'Pure White', colCode: 'WHT', stock: 20 },
      { size: 'L', colour: 'Midnight Navy', colCode: 'NVY', stock: 12 },
    ],
  },
  {
    name: 'Onyx Satin Tie-Neck Evening Shirt',
    slug: 'onyx-satin-tie-neck-evening-shirt',
    base_sku: 'SR-WSH-115',
    description: 'Lustrous obsidian cupro-satin blouse featuring a sculptural integrated neck tie and gathered bishop sleeves.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-shirts',
    fabric: 'Cupro Silk-Touch Satin',
    fit: 'Soft Draped Fit',
    pattern: 'Lustre Solid',
    care_instructions: 'Dry clean recommended.',
    mrp_price: 4299,
    selling_price: 3499,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-shirt-onyx-satin',
    variants: [
      { size: 'XS', colour: 'Onyx Black', colCode: 'ONY', stock: 10 },
      { size: 'S', colour: 'Onyx Black', colCode: 'ONY', stock: 16 },
      { size: 'M', colour: 'Champagne Gold', colCode: 'GLD', stock: 11 },
    ],
  },
  {
    name: 'Olive Contrast-Tipped Polo Shirt',
    slug: 'olive-linen-resort-relaxed-shirt',
    base_sku: 'SR-WSH-116',
    description: 'Earth olive breathable cotton-pique short-sleeve polo shirt featuring an open V-placket and crisp black-and-white contrast tipping on the collar and cuffs.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-shirts',
    fabric: '100% Breathable Pique Cotton',
    fit: 'Tailored Polo Fit',
    pattern: 'Contrast Tipped Solid',
    care_instructions: 'Machine wash cold gentle cycle. Line dry.',
    mrp_price: 3499,
    selling_price: 2899,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-shirt-olive-linen',
    variants: [
      { size: 'S', colour: 'Olive Slate', colCode: 'OLV', stock: 14 },
      { size: 'M', colour: 'Olive Slate', colCode: 'OLV', stock: 16 },
      { size: 'L', colour: 'Warm Ivory', colCode: 'IVR', stock: 10 },
    ],
  },
  {
    name: 'Obsidian Sculpt Seamless Active Set',
    slug: 'obsidian-sculpt-seamless-active-set',
    base_sku: 'SR-WSP-117',
    description: 'Two-piece high-support seamless activewear set pairing a sculpted studio bra with high-rise contour leggings.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-sportswear',
    fabric: '78% Recycled Nylon, 22% Lycra',
    fit: 'Second-Skin Compression Fit',
    pattern: 'Matte Ribbed Contour',
    care_instructions: 'Machine wash cold. Do not use fabric softener.',
    mrp_price: 3999,
    selling_price: 3299,
    is_featured: true,
    is_new_arrival: true,
    is_best_seller: true,
    imageBase: 'womens-sportswear-obsidian-set',
    variants: [
      { size: 'XS', colour: 'Onyx Black', colCode: 'ONY', stock: 15 },
      { size: 'S', colour: 'Onyx Black', colCode: 'ONY', stock: 22 },
      { size: 'M', colour: 'Onyx Black', colCode: 'ONY', stock: 20 },
      { size: 'L', colour: 'Charcoal', colCode: 'CHR', stock: 14 },
    ],
  },
  {
    name: 'Crimson Ribbed Sculpt Active Set',
    slug: 'champagne-trim-studio-zip-jacket',
    base_sku: 'SR-WSP-118',
    description: 'Two-piece crimson ribbed seamless studio activewear set featuring a high-neck racer tank and squat-proof high-waist compression leggings.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-sportswear',
    fabric: 'Seamless Ribbed Nylon-Spandex Knit',
    fit: 'Contour Athletic Compression Fit',
    pattern: 'Ribbed Solid',
    care_instructions: 'Machine wash cold gentle cycle. Hang dry.',
    mrp_price: 4499,
    selling_price: 3699,
    is_featured: true,
    is_new_arrival: false,
    is_best_seller: false,
    imageBase: 'womens-sportswear-crimson-set',
    variants: [
      { size: 'S', colour: 'Onyx Black', colCode: 'ONY', stock: 12 },
      { size: 'M', colour: 'Onyx Black', colCode: 'ONY', stock: 16 },
      { size: 'L', colour: 'Champagne Gold', colCode: 'GLD', stock: 9 },
    ],
  },
  {
    name: 'Emerald Teal Seamless Active Set',
    slug: 'olive-compression-high-waist-leggings',
    base_sku: 'SR-WSP-119',
    description: 'Sculpted emerald-teal performance seamless sports bra and high-waist compression leggings engineered for high-intensity studio and gym sessions.',
    brand_slug: 'sr-essentials',
    cat_slug: 'women-sportswear',
    fabric: 'Matte Peached Nylon-Spandex',
    fit: 'High-Rise Compression Fit',
    pattern: 'Solid Matte Finish',
    care_instructions: 'Machine wash cold. Lay flat to dry.',
    mrp_price: 2999,
    selling_price: 2399,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: true,
    imageBase: 'womens-sportswear-teal-set',
    variants: [
      { size: 'XS', colour: 'Olive Slate', colCode: 'OLV', stock: 14 },
      { size: 'S', colour: 'Olive Slate', colCode: 'OLV', stock: 20 },
      { size: 'M', colour: 'Onyx Black', colCode: 'ONY', stock: 18 },
    ],
  },
  {
    name: 'Midnight Seamless Tennis Skort Dress',
    slug: 'midnight-seamless-tennis-skort-dress',
    base_sku: 'SR-WSP-120',
    description: 'Breathable midnight navy court dress with crisp ivory collar trim, micro-pleated skirt, and built-in supportive inner shorts.',
    brand_slug: 'sr-signature',
    cat_slug: 'women-sportswear',
    fabric: 'Moisture-Wicking Micro-Pique Stretch',
    fit: 'Fitted Bodice / Pleated Skirt',
    pattern: 'Contrast Trim Solid',
    care_instructions: 'Machine wash cold gentle cycle.',
    mrp_price: 4299,
    selling_price: 3599,
    is_featured: false,
    is_new_arrival: true,
    is_best_seller: false,
    imageBase: 'womens-sportswear-tennis-dress',
    variants: [
      { size: 'XS', colour: 'Midnight Navy', colCode: 'NVY', stock: 10 },
      { size: 'S', colour: 'Midnight Navy', colCode: 'NVY', stock: 14 },
      { size: 'M', colour: 'Warm Ivory', colCode: 'IVR', stock: 11 },
    ],
  },
];

function findLocalCatalogImage(imageBase) {
  const catalogDir = path.join(rootDir, 'public', 'catalog');
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
    const filePath = path.join(catalogDir, `${imageBase}${ext}`);
    if (fs.existsSync(filePath)) {
      return `/catalog/${imageBase}${ext}`;
    }
  }
  return null;
}

async function run() {
  const { data: womenCat, error: womenErr } = await sb
    .from('categories')
    .select('id')
    .eq('slug', 'women')
    .single();
  if (womenErr) throw womenErr;

  const { error: catErr } = await sb.from('categories').upsert(
    NEW_CATEGORIES.map((c) => ({
      name: c.name,
      slug: c.slug,
      department: 'women',
      parent_id: womenCat.id,
      display_order: c.display_order,
      is_active: true,
    })),
    { onConflict: 'slug' }
  );
  if (catErr) throw catErr;

  const { error: sizeErr } = await sb.from('sizes').upsert(
    [{ code: 'FREE', label: 'Free Size (Saree + Unstitched Blouse)', department: 'women', sort_order: 10, is_active: true }],
    { onConflict: 'code' }
  );
  if (sizeErr) throw sizeErr;

  const { error: colErr } = await sb.from('colours').upsert(
    NEW_COLOURS.map((c) => ({ ...c, is_active: true })),
    { onConflict: 'name' }
  );
  if (colErr) throw colErr;

  const [{ data: cats }, { data: bls }, { data: sizes }, { data: cols }] = await Promise.all([
    sb.from('categories').select('id, slug'),
    sb.from('brand_lines').select('id, slug'),
    sb.from('sizes').select('id, code'),
    sb.from('colours').select('id, name'),
  ]);

  const catMap = Object.fromEntries((cats || []).map((r) => [r.slug, r.id]));
  const blMap = Object.fromEntries((bls || []).map((r) => [r.slug, r.id]));
  const sizeMap = Object.fromEntries((sizes || []).map((r) => [r.code, r.id]));
  const colMap = Object.fromEntries((cols || []).map((r) => [r.name, r.id]));

  let insertedProducts = 0;
  let attachedImages = 0;
  let insertedVariants = 0;

  for (const prod of PRODUCTS) {
    const { data: existingProd } = await sb
      .from('products')
      .select('id')
      .eq('slug', prod.slug)
      .maybeSingle();

    let productId = existingProd?.id;
    if (productId) {
      await sb
        .from('products')
        .update({
          name: prod.name,
          description: prod.description,
          fabric: prod.fabric,
          fit: prod.fit,
          pattern: prod.pattern,
        })
        .eq('id', productId);
    } else {
      const { data: created, error: prodErr } = await sb
        .from('products')
        .insert({
          name: prod.name,
          slug: prod.slug,
          base_sku: prod.base_sku,
          description: prod.description,
          brand_line_id: blMap[prod.brand_slug],
          category_id: catMap[prod.cat_slug],
          department: 'women',
          fabric: prod.fabric,
          fit: prod.fit,
          pattern: prod.pattern,
          care_instructions: prod.care_instructions,
          mrp_price: prod.mrp_price,
          selling_price: prod.selling_price,
          is_featured: prod.is_featured,
          is_new_arrival: prod.is_new_arrival,
          is_best_seller: prod.is_best_seller,
          status: 'active',
        })
        .select('id')
        .single();
      if (prodErr) throw prodErr;
      productId = created.id;
      insertedProducts += 1;
    }

    const localImgUrl = findLocalCatalogImage(prod.imageBase);
    if (localImgUrl) {
      const { data: existingImgs } = await sb
        .from('product_images')
        .select('id')
        .eq('product_id', productId);
      if (!existingImgs?.length) {
        const { error: imgErr } = await sb.from('product_images').insert({
          product_id: productId,
          image_url: localImgUrl,
          alt_text: `${prod.name} editorial studio view`,
          is_primary: true,
          sort_order: 0,
        });
        if (imgErr) throw imgErr;
        attachedImages += 1;
      }
    }

    for (const v of prod.variants) {
      const sizeId = sizeMap[v.size];
      const colourId = colMap[v.colour];
      const sku = `${prod.base_sku}-${v.size}-${v.colCode}`;

      const { data: existingVar } = await sb
        .from('product_variants')
        .select('id')
        .eq('product_id', productId)
        .eq('size_id', sizeId)
        .eq('colour_id', colourId)
        .maybeSingle();

      if (!existingVar) {
        const { data: createdVar, error: varErr } = await sb
          .from('product_variants')
          .insert({
            product_id: productId,
            size_id: sizeId,
            colour_id: colourId,
            sku,
            stock_quantity: v.stock,
            low_stock_threshold: 4,
            is_active: true,
          })
          .select('id, stock_quantity')
          .single();
        if (varErr) throw varErr;
        insertedVariants += 1;

        const { error: movErr } = await sb.from('inventory_movements').insert({
          variant_id: createdVar.id,
          movement_type: 'initial_stock',
          quantity_change: createdVar.stock_quantity,
          previous_stock: 0,
          new_stock: createdVar.stock_quantity,
          reason: 'Initial women collection catalog seed (20 products)',
        });
        if (movErr) throw movErr;
      }
    }
  }

  const { count: womenCount } = await sb
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('department', 'women')
    .eq('status', 'active');

  console.log(
    JSON.stringify({
      insertedProducts,
      attachedImages,
      insertedVariants,
      totalActiveWomenProducts: womenCount,
    })
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
