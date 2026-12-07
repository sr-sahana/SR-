import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabaseClient';
import { execQuery } from './crudHelper';

const PRODUCT_SELECT = `
  id, name, slug, base_sku, description, department, fabric, fit, pattern,
  care_instructions, size_chart_notes, mrp_price, selling_price,
  is_featured, is_new_arrival, is_best_seller, created_at,
  brand_line:brand_lines(id, name, slug),
  category:categories(id, name, slug, department, parent_id),
  images:product_images(id, image_url, alt_text, is_primary, sort_order, colour_id),
  variants:product_variants(
    id, sku, stock_quantity, low_stock_threshold, price_override, mrp_override, is_active,
    size:sizes(id, code, label, department, measurements, sort_order),
    colour:colours(id, name, hex_code, sort_order)
  )
`;

export function normalizeProduct(product) {
  if (!product) return null;
  const images = [...(product.images || [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });
  const variants = (product.variants || []).filter((v) => v.is_active);
  const totalStock = variants.reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0);
  const prices = variants.map((v) => Number(v.price_override ?? product.selling_price));
  const minPrice = prices.length ? Math.min(...prices) : Number(product.selling_price);

  return {
    ...product,
    images,
    primaryImage: images[0]?.image_url || null,
    variants,
    totalStock,
    effectivePrice: minPrice,
  };
}

export const storefrontService = {
  async getStoreBootstrap() {
    if (!isSupabaseConfigured || !supabase) {
      return {
        categories: [],
        brandLines: [],
        sizes: [],
        colours: [],
        siteContent: {},
        businessSettings: {},
        shippingMethods: [],
      };
    }

    const [catRes, blRes, sizeRes, colRes, contentRes, bizRes, shipRes] = await Promise.all([
      supabase.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
      supabase.from('brand_lines').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('sizes').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('colours').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('site_content').select('*').eq('is_active', true).order('display_order', { ascending: true }),
      supabase.from('business_settings').select('key, value').eq('is_public', true),
      supabase.from('shipping_methods').select('*').eq('is_active', true).order('charge', { ascending: true }),
    ]);

    const siteContent = {};
    for (const row of contentRes.data || []) {
      siteContent[row.section_key] = row;
    }

    const businessSettings = {};
    for (const row of bizRes.data || []) {
      businessSettings[row.key] = row.value;
    }

    return {
      categories: catRes.data || [],
      brandLines: blRes.data || [],
      sizes: sizeRes.data || [],
      colours: colRes.data || [],
      siteContent,
      businessSettings,
      shippingMethods: shipRes.data || [],
      allContentRows: contentRes.data || [],
    };
  },

  async listActiveProducts(filters = {}) {
    if (!isSupabaseConfigured || !supabase) return [];

    let query = supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('status', 'active');

    if (filters.department && ['men', 'women', 'kids', 'unisex'].includes(filters.department)) {
      if (filters.department === 'unisex') {
        query = query.eq('department', 'unisex');
      } else {
        query = query.in('department', [filters.department, 'unisex']);
      }
    }

    if (filters.featured) query = query.eq('is_featured', true);
    if (filters.newArrival) query = query.eq('is_new_arrival', true);
    if (filters.bestSeller) query = query.eq('is_best_seller', true);

    const data = await execQuery(
      query.order('created_at', { ascending: false }),
      'Failed to load products.'
    );

    let items = (data || []).map(normalizeProduct);

    if (filters.categorySlug) {
      items = items.filter((p) => p.category?.slug === filters.categorySlug);
    }

    if (filters.brandLineSlug) {
      items = items.filter((p) => p.brand_line?.slug === filters.brandLineSlug);
    }

    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.fabric || '').toLowerCase().includes(q) ||
          (p.category?.name || '').toLowerCase().includes(q) ||
          (p.brand_line?.name || '').toLowerCase().includes(q)
      );
    }

    if (filters.sizeCodes?.length) {
      items = items.filter((p) =>
        p.variants.some((v) => filters.sizeCodes.includes(v.size?.code) && v.stock_quantity > 0)
      );
    }

    if (filters.colourNames?.length) {
      items = items.filter((p) =>
        p.variants.some((v) => filters.colourNames.includes(v.colour?.name))
      );
    }

    if (filters.inStockOnly) {
      items = items.filter((p) => p.totalStock > 0);
    }

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      const min = Number(filters.minPrice);
      if (!Number.isNaN(min)) items = items.filter((p) => p.effectivePrice >= min);
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      const max = Number(filters.maxPrice);
      if (!Number.isNaN(max)) items = items.filter((p) => p.effectivePrice <= max);
    }

    switch (filters.sort) {
      case 'price_asc':
        items.sort((a, b) => a.effectivePrice - b.effectivePrice);
        break;
      case 'price_desc':
        items.sort((a, b) => b.effectivePrice - a.effectivePrice);
        break;
      case 'featured':
        items.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
        break;
      default:
        break;
    }

    return items;
  },

  async getProductBySlug(slug) {
    const sb = requireSupabase();
    const product = await execQuery(
      sb.from('products').select(PRODUCT_SELECT).eq('slug', slug).eq('status', 'active').maybeSingle(),
      'Failed to load product details.'
    );
    if (!product) return null;

    const normalized = normalizeProduct(product);

    const [{ data: reviews }, { data: related }] = await Promise.all([
      sb
        .from('reviews')
        .select('id, rating, title, comment, is_verified_purchase, created_at, user:profiles(full_name)')
        .eq('product_id', product.id)
        .eq('moderation_status', 'approved')
        .order('created_at', { ascending: false }),
      sb
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('status', 'active')
        .eq('department', product.department)
        .neq('id', product.id)
        .limit(4),
    ]);

    return {
      product: normalized,
      reviews: reviews || [],
      relatedProducts: (related || []).map(normalizeProduct),
    };
  },

  async hydrateVariantsByIds(variantIds) {
    if (!isSupabaseConfigured || !supabase || !variantIds?.length) return [];
    const data = await execQuery(
      supabase
        .from('product_variants')
        .select(`
          id, sku, stock_quantity, price_override, mrp_override, is_active,
          size:sizes(id, code, label),
          colour:colours(id, name, hex_code),
          product:products(
            id, name, slug, selling_price, mrp_price, status, department,
            images:product_images(image_url, is_primary, sort_order, colour_id)
          )
        `)
        .in('id', variantIds),
      'Failed to load bag items.'
    );
    return (data || []).filter((v) => v.is_active && v.product?.status === 'active');
  },

  async getUserCartItems(userId) {
    const sb = requireSupabase();
    const cart = await execQuery(
      sb.from('carts').select('id').eq('user_id', userId).maybeSingle(),
      'Failed to load cart.'
    );
    if (!cart) return [];
    const rows = await execQuery(
      sb.from('cart_items').select('variant_id, quantity').eq('cart_id', cart.id),
      'Failed to load cart items.'
    );
    return rows || [];
  },

  async ensureUserCartId(userId) {
    const sb = requireSupabase();
    const existing = await execQuery(
      sb.from('carts').select('id').eq('user_id', userId).maybeSingle(),
      'Failed to check cart.'
    );
    if (existing) return existing.id;
    const created = await execQuery(
      sb.from('carts').insert({ user_id: userId }).select('id').single(),
      'Failed to create cart.'
    );
    return created.id;
  },

  async upsertUserCartItem(userId, variantId, quantity) {
    const sb = requireSupabase();
    const cartId = await this.ensureUserCartId(userId);
    if (quantity <= 0) {
      await execQuery(
        sb.from('cart_items').delete().eq('cart_id', cartId).eq('variant_id', variantId),
        'Failed to remove bag item.'
      );
      return;
    }
    await execQuery(
      sb
        .from('cart_items')
        .upsert({ cart_id: cartId, variant_id: variantId, quantity }, { onConflict: 'cart_id,variant_id' }),
      'Failed to update bag item.'
    );
  },

  async removeUserCartItem(userId, variantId) {
    const sb = requireSupabase();
    const cart = await execQuery(sb.from('carts').select('id').eq('user_id', userId).maybeSingle(), 'Failed to access cart.');
    if (!cart) return;
    await execQuery(
      sb.from('cart_items').delete().eq('cart_id', cart.id).eq('variant_id', variantId),
      'Failed to remove bag item.'
    );
  },

  async clearUserCart(userId) {
    const sb = requireSupabase();
    const cart = await execQuery(sb.from('carts').select('id').eq('user_id', userId).maybeSingle(), 'Failed to access cart.');
    if (!cart) return;
    await execQuery(sb.from('cart_items').delete().eq('cart_id', cart.id), 'Failed to clear bag.');
  },

  async getUserWishlistProductIds(userId) {
    const sb = requireSupabase();
    const wl = await execQuery(sb.from('wishlists').select('id').eq('user_id', userId).maybeSingle(), 'Failed to load wishlist.');
    if (!wl) return [];
    const items = await execQuery(sb.from('wishlist_items').select('product_id').eq('wishlist_id', wl.id), 'Failed to load wishlist items.');
    return (items || []).map((i) => i.product_id);
  },

  async listWishlistProducts(productIds) {
    if (!isSupabaseConfigured || !supabase || !productIds?.length) return [];
    const data = await execQuery(
      supabase.from('products').select(PRODUCT_SELECT).in('id', productIds).eq('status', 'active'),
      'Failed to load saved products.'
    );
    return (data || []).map(normalizeProduct);
  },

  async toggleUserWishlist(userId, productId, currentlySaved) {
    const sb = requireSupabase();
    let wl = await execQuery(sb.from('wishlists').select('id').eq('user_id', userId).maybeSingle(), 'Failed to access wishlist.');
    if (!wl) {
      wl = await execQuery(sb.from('wishlists').insert({ user_id: userId }).select('id').single(), 'Failed to create wishlist.');
    }
    if (currentlySaved) {
      await execQuery(
        sb.from('wishlist_items').delete().eq('wishlist_id', wl.id).eq('product_id', productId),
        'Failed to remove from wishlist.'
      );
      return false;
    }
    await execQuery(
      sb.from('wishlist_items').upsert({ wishlist_id: wl.id, product_id: productId }, { onConflict: 'wishlist_id,product_id' }),
      'Failed to save to wishlist.'
    );
    return true;
  },

  async listAddresses(userId) {
    const sb = requireSupabase();
    return execQuery(
      sb.from('addresses').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at', { ascending: false }),
      'Failed to load saved addresses.'
    );
  },

  async saveAddress(userId, payload, id = null) {
    const sb = requireSupabase();
    if (payload.is_default) {
      await sb.from('addresses').update({ is_default: false }).eq('user_id', userId);
    }
    if (id) {
      return execQuery(sb.from('addresses').update(payload).eq('id', id).eq('user_id', userId).select().single(), 'Failed to update address.');
    }
    return execQuery(sb.from('addresses').insert({ ...payload, user_id: userId }).select().single(), 'Failed to save address.');
  },

  async deleteAddress(userId, id) {
    const sb = requireSupabase();
    await execQuery(sb.from('addresses').delete().eq('id', id).eq('user_id', userId), 'Failed to delete address.');
  },

  async previewCheckoutQuote({ items, shippingMethodId, couponCode, destinationState }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('preview_checkout_quote', {
        p_items: items,
        p_shipping_method_id: shippingMethodId || null,
        p_coupon_code: couponCode || null,
        p_destination_state: destinationState || 'Karnataka',
      }),
      'Failed to calculate order summary.'
    );
  },

  async placeOrder({ items, shippingAddress, billingAddress, shippingMethodId, couponCode, paymentMethod, customerNotes }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('place_order', {
        p_items: items,
        p_shipping_address: shippingAddress,
        p_billing_address: billingAddress || shippingAddress,
        p_shipping_method_id: shippingMethodId || null,
        p_coupon_code: couponCode || null,
        p_payment_method: paymentMethod,
        p_customer_notes: customerNotes || null,
      }),
      'Failed to place your order.'
    );
  },

  async listCustomerOrders(userId) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('orders')
        .select('*, items:order_items(*), payments:payments(*), returns:return_requests(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      'Failed to load your orders.'
    );
  },

  async getCustomerOrderByNumber(userId, orderNumber) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('orders')
        .select('*, items:order_items(*), payments:payments(*), returns:return_requests(*)')
        .eq('user_id', userId)
        .eq('order_number', orderNumber)
        .maybeSingle(),
      'Failed to load order details.'
    );
  },

  async submitReturnRequest({ orderId, orderItemId = null, userId, requestType, reason, conditionNotes }) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('return_requests')
        .insert({
          order_id: orderId,
          order_item_id: orderItemId,
          user_id: userId,
          request_type: requestType,
          reason,
          condition_notes: conditionNotes || null,
        })
        .select()
        .single(),
      'Failed to submit return/exchange request.'
    );
  },

  async submitProductReview({ productId, userId, rating, title, comment }) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('reviews')
        .insert({
          product_id: productId,
          user_id: userId,
          rating: Number(rating),
          title: title || null,
          comment,
        })
        .select()
        .single(),
      'Failed to submit review. Note: one review per product is allowed.'
    );
  },
};
