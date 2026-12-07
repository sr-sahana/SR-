import { getErrorMessage, requireSupabase } from '../lib/supabaseClient';

export async function execQuery(promise, fallbackMessage) {
  const { data, error } = await promise;
  if (error) {
    throw new Error(getErrorMessage(error, fallbackMessage));
  }
  return data;
}

export async function logActivity(action, entityType, entityId = null, details = {}) {
  try {
    const sb = requireSupabase();
    await sb.rpc('log_admin_activity', {
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId ? String(entityId) : null,
      p_details: details,
    });
  } catch {
    // Do not block primary admin workflow if non-critical audit logging fails
  }
}

export function createTableCrud(tableName, orderBy = { column: 'created_at', ascending: false }) {
  return {
    async list(select = '*') {
      const sb = requireSupabase();
      return execQuery(
        sb.from(tableName).select(select).order(orderBy.column, { ascending: orderBy.ascending }),
        `Failed to load ${tableName}.`
      );
    },
    async create(payload) {
      const sb = requireSupabase();
      const created = await execQuery(
        sb.from(tableName).insert(payload).select().single(),
        `Failed to create ${tableName} record.`
      );
      await logActivity(`create_${tableName}`, tableName, created.id, payload);
      return created;
    },
    async update(id, payload) {
      const sb = requireSupabase();
      const updated = await execQuery(
        sb.from(tableName).update(payload).eq('id', id).select().single(),
        `Failed to update ${tableName} record.`
      );
      await logActivity(`update_${tableName}`, tableName, id, payload);
      return updated;
    },
    async remove(id) {
      const sb = requireSupabase();
      await execQuery(sb.from(tableName).delete().eq('id', id), `Failed to delete ${tableName} record.`);
      await logActivity(`delete_${tableName}`, tableName, id, {});
    },
  };
}
