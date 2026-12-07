import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Warehouse, Eye } from 'lucide-react';
import { suppliersService } from '../../services/catalogService';
import { requireSupabase } from '../../lib/supabaseClient';
import { execQuery } from '../../services/crudHelper';
import { formatDate, formatINR, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const EMPTY_FORM = {
  name: '',
  code: '',
  contact_person: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  gstin: '',
  notes: '',
  is_active: true,
};

export function AdminSuppliersPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [inspectSupplier, setInspectSupplier] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [linkedProducts, setLinkedProducts] = useState([]);
  const [supplyMovements, setSupplyMovements] = useState([]);

  const openInspect = async (supplier) => {
    setInspectSupplier(supplier);
    setInspectLoading(true);
    setLinkedProducts([]);
    setSupplyMovements([]);
    try {
      const sb = requireSupabase();
      const [prods, moves] = await Promise.all([
        execQuery(
          sb
            .from('products')
            .select('id, name, base_sku, status, selling_price, department')
            .eq('supplier_id', supplier.id)
            .order('created_at', { ascending: false }),
          'Failed to load supplier products.'
        ),
        execQuery(
          sb
            .from('inventory_movements')
            .select('id, movement_type, quantity_change, unit_cost, reason, created_at, variant:product_variants(sku, product:products(name))')
            .eq('supplier_id', supplier.id)
            .order('created_at', { ascending: false })
            .limit(20),
          'Failed to load supplier inventory movements.'
        ),
      ]);
      setLinkedProducts(prods || []);
      setSupplyMovements(moves || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setInspectLoading(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await suppliersService.list());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name,
      code: s.code,
      contact_person: s.contact_person || '',
      phone: s.phone || '',
      email: s.email || '',
      address: s.address || '',
      city: s.city || '',
      state: s.state || '',
      gstin: s.gstin || '',
      notes: s.notes || '',
      is_active: s.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await suppliersService.update(editing.id, form);
        toast.success('Supplier updated.');
      } else {
        await suppliersService.create(form);
        toast.success('Supplier created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete supplier "${s.name}"?`)) return;
    try {
      await suppliersService.remove(s.id);
      toast.success('Supplier deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dealers & Textile Suppliers"
        description="Procurement vendors and garment suppliers linked to SR Clothing products and stock restocks."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Supplier
          </Button>
        }
      />

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Warehouse}
          title="No suppliers added"
          description="Register textile mills, tailors, or garment dealers for inventory tracking."
          action={<Button variant="primary" onClick={openCreate}>Add First Supplier</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Supplier</th>
                  <th className="py-3 px-4 text-left">Contact</th>
                  <th className="py-3 px-4 text-left">Location</th>
                  <th className="py-3 px-4 text-left">GSTIN</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {items.map((s) => (
                  <tr key={s.id} className="hover:bg-ed-surface-raised/60">
                    <td className="py-3 px-4">
                      <div className="font-medium text-ed-primary">{s.name}</div>
                      <div className="text-xs font-mono text-ed-muted">{s.code}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ed-secondary">
                      <div>{s.contact_person || '—'}</div>
                      <div className="text-ed-muted">{s.phone || s.email || ''}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ed-muted">
                      {[s.city, s.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-ed-secondary">{s.gstin || '—'}</td>
                    <td className="py-3 px-4">
                      <Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openInspect(s)} aria-label={`Inspect ${s.name}`}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(s)} aria-label={`Edit ${s.name}`}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(s)} aria-label={`Delete ${s.name}`}>
                        <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'New Supplier'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Supplier / Dealer Name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <Input label="Supplier Code" required placeholder="SUP-001" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Contact Person" value={form.contact_person} onChange={(e) => setForm((p) => ({ ...p, contact_person: e.target.value }))} />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </div>
          <Input label="Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="City" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
            <Input label="State" value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} />
            <Input label="Supplier GSTIN (Optional)" value={form.gstin} onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))} />
          </div>
          <Textarea label="Notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
          <label className="flex items-center gap-2 text-sm text-ed-secondary cursor-pointer">
            <input type="checkbox" className="accent-[#C99A58]" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
            Active Supplier
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Supplier</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(inspectSupplier)}
        onClose={() => setInspectSupplier(null)}
        title={inspectSupplier ? `${inspectSupplier.name} (${inspectSupplier.code})` : 'Supplier Details'}
        subtitle={inspectSupplier ? [inspectSupplier.city, inspectSupplier.state].filter(Boolean).join(', ') || 'Supplier record & linked catalogue' : ''}
        maxWidth="max-w-3xl"
      >
        {inspectSupplier && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-ed-surface-raised p-4 border border-ed-border text-xs">
              <div>
                <div className="text-ed-muted uppercase tracking-wider">Contact</div>
                <div className="text-ed-primary font-medium mt-0.5">{inspectSupplier.contact_person || '—'}</div>
                <div className="text-ed-secondary">{inspectSupplier.phone || inspectSupplier.email || '—'}</div>
              </div>
              <div>
                <div className="text-ed-muted uppercase tracking-wider">GSTIN</div>
                <div className="text-ed-primary font-mono mt-0.5">{inspectSupplier.gstin || '—'}</div>
              </div>
              <div>
                <div className="text-ed-muted uppercase tracking-wider">Address</div>
                <div className="text-ed-secondary mt-0.5">{inspectSupplier.address || '—'}</div>
              </div>
            </div>

            {inspectSupplier.notes && (
              <div className="text-xs text-ed-secondary bg-ed-canvas-soft border border-ed-border rounded-xl p-3">
                <span className="text-ed-muted uppercase tracking-wider mr-2">Notes:</span>
                {inspectSupplier.notes}
              </div>
            )}

            {inspectLoading ? (
              <LoadingState />
            ) : (
              <>
                <div className="space-y-2.5">
                  <h3 className="text-xs uppercase tracking-[0.16em] text-ed-accent-light font-semibold">
                    Associated Products ({linkedProducts.length})
                  </h3>
                  {linkedProducts.length === 0 ? (
                    <p className="text-xs text-ed-muted py-3 border border-ed-border/70 rounded-xl px-4">
                      No products are currently linked to this supplier.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-ed-border overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-ed-canvas-soft border-b border-ed-border text-ed-muted uppercase">
                          <tr>
                            <th className="py-2.5 px-3 text-left">Product</th>
                            <th className="py-2.5 px-3 text-left">Department</th>
                            <th className="py-2.5 px-3 text-right">Selling Price</th>
                            <th className="py-2.5 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ed-border/60">
                          {linkedProducts.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2.5 px-3">
                                <div className="font-medium text-ed-primary">{p.name}</div>
                                <div className="font-mono text-ed-muted">{p.base_sku}</div>
                              </td>
                              <td className="py-2.5 px-3 text-ed-secondary">{titleCase(p.department)}</td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-ed-primary">{formatINR(p.selling_price)}</td>
                              <td className="py-2.5 px-3 text-right"><StatusBadge status={p.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs uppercase tracking-[0.16em] text-ed-accent-light font-semibold">
                    Recent Stock & Supply Movements ({supplyMovements.length})
                  </h3>
                  {supplyMovements.length === 0 ? (
                    <p className="text-xs text-ed-muted py-3 border border-ed-border/70 rounded-xl px-4">
                      No supply or restock movements recorded for this supplier yet.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-ed-border overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-ed-canvas-soft border-b border-ed-border text-ed-muted uppercase">
                          <tr>
                            <th className="py-2.5 px-3 text-left">SKU / Item</th>
                            <th className="py-2.5 px-3 text-left">Type</th>
                            <th className="py-2.5 px-3 text-right">Qty Change</th>
                            <th className="py-2.5 px-3 text-right">Unit Cost</th>
                            <th className="py-2.5 px-3 text-right">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ed-border/60">
                          {supplyMovements.map((m) => (
                            <tr key={m.id}>
                              <td className="py-2.5 px-3">
                                <div className="font-medium text-ed-primary">{m.variant?.product?.name || 'Variant'}</div>
                                <div className="font-mono text-ed-muted">{m.variant?.sku || m.reason || '—'}</div>
                              </td>
                              <td className="py-2.5 px-3 text-ed-secondary">{titleCase(m.movement_type)}</td>
                              <td className={`py-2.5 px-3 text-right tabular-nums font-medium ${m.quantity_change >= 0 ? 'text-ed-success' : 'text-ed-error'}`}>
                                {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-ed-secondary">
                                {m.unit_cost != null ? formatINR(m.unit_cost) : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-right text-ed-muted tabular-nums">
                                {formatDate(m.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
