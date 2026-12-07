import { requireSupabase } from '../lib/supabaseClient';
import { execQuery, logActivity } from './crudHelper';
import { deleteImageAsset, uploadImageAsset } from './storageService';

export const productService = {
  async listProducts() {
    const sb = requireSupabase();
    const rows = await execQuery(
      sb
        .from('products')
        .select(`
          *,
          brand_line:brand_lines(id, name),
          category:categories(id, name, department),
          supplier:suppliers(id, name, code),
          images:product_images(id, image_url, storage_path, alt_text, is_primary, sort_order, colour_id),
          variants:product_variants(
            id, sku, stock_quantity, low_stock_threshold, price_override, mrp_override, is_active,
            size:sizes(id, code, label),
            colour:colours(id, name, hex_code)
          )
        `)
        .order('created_at', { ascending: false }),
      'Failed to load products.'
    );
    return (rows || []).map((p) => ({
      ...p,
      images: [...(p.images || [])].sort(
        (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
      ),
    }));
  },

  async createProduct(payload) {
    const sb = requireSupabase();
    const created = await execQuery(
      sb.from('products').insert(payload).select().single(),
      'Failed to create product.'
    );
    await logActivity('create_product', 'product', created.id, { name: created.name, sku: created.base_sku });
    return created;
  },

  async updateProduct(id, payload) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('products').update(payload).eq('id', id).select().single(),
      'Failed to update product.'
    );
    await logActivity('update_product', 'product', id, { name: updated.name });
    return updated;
  },

  async archiveProduct(id) {
    return this.updateProduct(id, { status: 'archived' });
  },

  async bulkUpdateProductStatus(ids, status) {
    if (!ids?.length) return [];
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('products').update({ status }).in('id', ids).select('id, status'),
      'Failed to update selected products.'
    );
    await logActivity('bulk_update_product_status', 'product', ids[0], {
      count: ids.length,
      status,
    });
    return updated;
  },

  async deleteProduct(id) {
    const sb = requireSupabase();
    const orderRefs = await execQuery(
      sb.from('order_items').select('id').eq('product_id', id).limit(1),
      'Failed to check order references.'
    );
    if (orderRefs && orderRefs.length > 0) {
      throw new Error('This product has historical orders. Archive it instead of deleting.');
    }
    const imgs = await execQuery(
      sb.from('product_images').select('storage_path').eq('product_id', id),
      'Failed to fetch product images.'
    );
    for (const img of imgs || []) {
      if (img.storage_path) await deleteImageAsset('product-media', img.storage_path);
    }
    await execQuery(sb.from('products').delete().eq('id', id), 'Failed to delete product (check if referenced by orders).');
    await logActivity('delete_product', 'product', id, {});
  },

  async uploadProductImage(productId, file, { colourId = null, altText = '', isPrimary = false, sortOrder = 0 } = {}) {
    const sb = requireSupabase();
    const { publicUrl, storagePath } = await uploadImageAsset(file, 'product-media', `products/${productId}`);
    const row = await execQuery(
      sb
        .from('product_images')
        .insert({
          product_id: productId,
          colour_id: colourId || null,
          image_url: publicUrl,
          storage_path: storagePath,
          alt_text: altText || file.name,
          is_primary: false,
          sort_order: sortOrder,
        })
        .select()
        .single(),
      'Failed to save product image record.'
    );

    if (isPrimary) {
      await execQuery(
        sb.rpc('set_primary_product_image', { p_product_id: productId, p_image_id: row.id }),
        'Failed to set primary image.'
      );
    }

    await logActivity('upload_product_image', 'product_image', row.id, { productId });
    return row;
  },

  async setPrimaryImage(productId, imageId) {
    const sb = requireSupabase();
    await execQuery(
      sb.rpc('set_primary_product_image', { p_product_id: productId, p_image_id: imageId }),
      'Failed to set primary image.'
    );
  },

  async reorderProductImages(orderedImages) {
    const sb = requireSupabase();
    await Promise.all(
      orderedImages.map((img, idx) =>
        execQuery(
          sb.from('product_images').update({ sort_order: idx }).eq('id', img.id),
          'Failed to reorder product images.'
        )
      )
    );
  },

  async deleteProductImage(image) {
    const sb = requireSupabase();
    if (image.storage_path) {
      await deleteImageAsset('product-media', image.storage_path);
    }
    await execQuery(sb.from('product_images').delete().eq('id', image.id), 'Failed to delete product image.');
  },

  async createVariant(payload) {
    const sb = requireSupabase();
    const created = await execQuery(
      sb.from('product_variants').insert(payload).select().single(),
      'Failed to create product variant.'
    );
    if (created.stock_quantity > 0) {
      await sb.from('inventory_movements').insert({
        variant_id: created.id,
        movement_type: 'initial_stock',
        quantity_change: created.stock_quantity,
        previous_stock: 0,
        new_stock: created.stock_quantity,
        reason: 'Initial variant stock on creation',
      });
    }
    await logActivity('create_variant', 'product_variant', created.id, { sku: created.sku });
    return created;
  },

  async updateVariant(id, payload) {
    const sb = requireSupabase();
    const updated = await execQuery(
      sb.from('product_variants').update(payload).eq('id', id).select().single(),
      'Failed to update variant.'
    );
    await logActivity('update_variant', 'product_variant', id, payload);
    return updated;
  },

  async deleteVariant(id) {
    const sb = requireSupabase();
    await execQuery(sb.from('product_variants').delete().eq('id', id), 'Failed to delete variant.');
    await logActivity('delete_variant', 'product_variant', id, {});
  },
};
