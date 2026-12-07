import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';
import { couponsService } from '../../services/marketingAndSettingsService';
import { formatDate, formatINR } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const EMPTY_COUPON = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: 10,
  min_order_amount: 0,
  max_discount_amount: '',
  usage_limit: '',
  valid_from: new Date().toISOString().slice(0, 16),
  valid_until: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 16),
  is_active: true,
};

export function AdminCouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      setCoupons(await couponsService.list());
    } catch (err) {
      toast.error(err.message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load(true);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_COUPON);
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description || '',
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_amount: c.min_order_amount,
      max_discount_amount: c.max_discount_amount ?? '',
      usage_limit: c.usage_limit ?? '',
      valid_from: c.valid_from ? new Date(c.valid_from).toISOString().slice(0, 16) : '',
      valid_until: c.valid_until ? new Date(c.valid_until).toISOString().slice(0, 16) : '',
      is_active: c.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description,
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount || 0),
        max_discount_amount: form.max_discount_amount !== '' ? Number(form.max_discount_amount) : null,
        usage_limit: form.usage_limit !== '' ? Number(form.usage_limit) : null,
        valid_from: new Date(form.valid_from).toISOString(),
        valid_until: new Date(form.valid_until).toISOString(),
        is_active: form.is_active,
      };
      if (editing) await couponsService.update(editing.id, payload);
      else await couponsService.create(payload);
      toast.success('Coupon saved.');
      setModalOpen(false);
      await load(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coupons & Promotions"
        description="Manage percentage and fixed INR promo codes with minimum order and usage limits."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Create Coupon
          </Button>
        }
      />

      {loading ? (
        <LoadingState />
      ) : coupons.length === 0 ? (
        <EmptyState icon={Tag} title="No coupons created" description="Add promotional codes for seasonal launches." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Code</th>
                  <th className="py-3 px-4 text-left">Discount</th>
                  <th className="py-3 px-4 text-left">Min Order</th>
                  <th className="py-3 px-4 text-left">Validity</th>
                  <th className="py-3 px-4 text-left">Usage</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-ed-surface-raised/60">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-ed-accent-light">{c.code}</div>
                      <div className="text-xs text-ed-muted">{c.description}</div>
                    </td>
                    <td className="py-3 px-4 font-medium tabular-nums text-ed-primary">
                      {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatINR(c.discount_value)}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-ed-secondary">{formatINR(c.min_order_amount)}</td>
                    <td className="py-3 px-4 text-xs text-ed-muted">
                      {formatDate(c.valid_from)} → {formatDate(c.valid_until)}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-ed-secondary">
                      {c.used_count} / {c.usage_limit || '∞'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={c.is_active ? 'success' : 'neutral'}>{c.is_active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(c)}><Pencil className="w-3.5 h-3.5" /></Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          if (!window.confirm(`Delete coupon ${c.code}?`)) return;
                          try {
                            await couponsService.remove(c.id);
                            toast.success('Coupon deleted.');
                            await load(false);
                          } catch (err) {
                            toast.error(err.message);
                          }
                        }}
                      >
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Coupon' : 'New Coupon'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Code" required placeholder="SRWELCOME10" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} />
            <Select label="Discount Type" value={form.discount_type} onChange={(e) => setForm((p) => ({ ...p, discount_type: e.target.value }))}>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed INR (₹)</option>
            </Select>
          </div>
          <Input label="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Value" type="number" step="0.01" required value={form.discount_value} onChange={(e) => setForm((p) => ({ ...p, discount_value: e.target.value }))} />
            <Input label="Min Order (INR)" type="number" step="0.01" value={form.min_order_amount} onChange={(e) => setForm((p) => ({ ...p, min_order_amount: e.target.value }))} />
            <Input label="Max Cap (INR)" type="number" step="0.01" value={form.max_discount_amount} onChange={(e) => setForm((p) => ({ ...p, max_discount_amount: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Valid From" type="datetime-local" required value={form.valid_from} onChange={(e) => setForm((p) => ({ ...p, valid_from: e.target.value }))} />
            <Input label="Valid Until" type="datetime-local" required value={form.valid_until} onChange={(e) => setForm((p) => ({ ...p, valid_until: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input label="Usage Limit (Blank = Unlimited)" type="number" min="1" value={form.usage_limit} onChange={(e) => setForm((p) => ({ ...p, usage_limit: e.target.value }))} />
            <label className="flex items-center gap-2 text-sm text-ed-secondary mt-5 cursor-pointer">
              <input type="checkbox" className="accent-[#C99A58]" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Coupon</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
