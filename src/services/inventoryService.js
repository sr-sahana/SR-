import { requireSupabase } from '../lib/supabaseClient';
import { execQuery } from './crudHelper';

export const inventoryService = {
  async listVariantsWithStock() {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('product_variants')
        .select(`
          *,
          product:products(id, name, base_sku, department, status, supplier_id, selling_price, mrp_price),
          size:sizes(id, code, label),
          colour:colours(id, name, hex_code)
        `)
        .order('stock_quantity', { ascending: true }),
      'Failed to load inventory variants.'
    );
  },

  async adjustStock({ variantId, delta, movementType, reason, supplierId = null, unitCost = null }) {
    const sb = requireSupabase();
    return execQuery(
      sb.rpc('admin_adjust_variant_stock', {
        p_variant_id: variantId,
        p_delta: Number(delta),
        p_movement_type: movementType,
        p_reason: reason,
        p_supplier_id: supplierId || null,
        p_unit_cost: unitCost !== '' && unitCost !== null ? Number(unitCost) : null,
      }),
      'Failed to adjust variant stock.'
    );
  },

  async listMovements(limit = 100) {
    const sb = requireSupabase();
    return execQuery(
      sb
        .from('inventory_movements')
        .select(`
          *,
          variant:product_variants(id, sku, product:products(name), size:sizes(code), colour:colours(name)),
          supplier:suppliers(id, name),
          actor:profiles(full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(limit),
      'Failed to load stock movement ledger.'
    );
  },
};
