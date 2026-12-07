import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Truck } from 'lucide-react';
import { shippingMethodsService } from '../../services/marketingAndSettingsService';
import { formatINR } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const EMPTY_METHOD = {
  name: '',
  code: '',
  description: '',
  charge: 0,
  free_above_amount: '',
  estimated_days_min: 3,
  estimated_days_max: 7,
  zonesText: 'All India',
  is_active: true,
};

export function AdminShippingPage() {
  const toast = useToast();
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_METHOD);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      setMethods(await shippingMethodsService.list());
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
    setForm(EMPTY_METHOD);
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      name: m.name,
      code: m.code,
      description: m.description || '',
      charge: m.charge ?? 0,
      free_above_amount: m.free_above_amount ?? '',
      estimated_days_min: m.estimated_days_min ?? 3,
      estimated_days_max: m.estimated_days_max ?? 7,
      zonesText: Array.isArray(m.serviceable_zones) ? m.serviceable_zones.join(', ') : '',
      is_active: m.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toLowerCase(),
        description: form.description,
        charge: Number(form.charge || 0),
        free_above_amount: form.free_above_amount !== '' ? Number(form.free_above_amount) : null,
        estimated_days_min: form.estimated_days_min !== '' ? Number(form.estimated_days_min) : null,
        estimated_days_max: form.estimated_days_max !== '' ? Number(form.estimated_days_max) : null,
        serviceable_zones: form.zonesText.split(',').map((z) => z.trim()).filter(Boolean),
        is_active: form.is_active,
      };
      if (editing) await shippingMethodsService.update(editing.id, payload);
      else await shippingMethodsService.create(payload);
      toast.success('Shipping rule saved.');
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
        title="Shipping Rules & Delivery Zones"
        description="Configure Standard, Express, and zone-based shipping rates. Courier provider remains open for future integration."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Shipping Method
          </Button>
        }
      />

      {loading ? (
        <LoadingState />
      ) : methods.length === 0 ? (
        <EmptyState icon={Truck} title="No shipping rules" description="Add Standard and Express delivery rules." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {methods.map((m) => (
            <Card key={m.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-serif text-lg text-ed-primary">{m.name}</h3>
                    <div className="text-xs font-mono text-ed-muted">{m.code}</div>
                  </div>
                  <Badge tone={m.is_active ? 'success' : 'neutral'}>{m.is_active ? 'Active' : 'Inactive'}</Badge>
                </div>
                <p className="text-xs text-ed-secondary mt-2">{m.description || '—'}</p>
                <div className="grid grid-cols-2 gap-2 mt-4 text-xs bg-ed-surface-raised border border-ed-border p-3 rounded-xl text-ed-secondary">
                  <div>Charge: <strong className="text-ed-primary tabular-nums">{formatINR(m.charge)}</strong></div>
                  <div>Free above: <strong className="text-ed-primary tabular-nums">{m.free_above_amount ? formatINR(m.free_above_amount) : 'N/A'}</strong></div>
                  <div>ETA: <strong className="text-ed-primary">{m.estimated_days_min ?? '?'}–{m.estimated_days_max ?? '?'} days</strong></div>
                  <div>Zones: <strong className="text-ed-primary">{Array.isArray(m.serviceable_zones) && m.serviceable_zones.length ? m.serviceable_zones.join(', ') : 'All'}</strong></div>
                </div>
              </div>
              <div className="flex justify-end gap-1 mt-4 pt-3 border-t border-ed-border">
                <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    if (!window.confirm(`Delete ${m.name}?`)) return;
                    try {
                      await shippingMethodsService.remove(m.id);
                      toast.success('Shipping rule deleted.');
                      await load(false);
                    } catch (err) {
                      toast.error(err.message);
                    }
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Shipping Method' : 'New Shipping Method'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Method Name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <Input label="Code" required value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
          </div>
          <Textarea label="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Charge (INR)" type="number" step="0.01" min="0" value={form.charge} onChange={(e) => setForm((p) => ({ ...p, charge: e.target.value }))} />
            <Input label="Free Above (INR, Optional)" type="number" step="0.01" min="0" value={form.free_above_amount} onChange={(e) => setForm((p) => ({ ...p, free_above_amount: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Min Estimated Days" type="number" min="0" value={form.estimated_days_min} onChange={(e) => setForm((p) => ({ ...p, estimated_days_min: e.target.value }))} />
            <Input label="Max Estimated Days" type="number" min="0" value={form.estimated_days_max} onChange={(e) => setForm((p) => ({ ...p, estimated_days_max: e.target.value }))} />
          </div>
          <Input label="Serviceable Zones (Comma-separated)" value={form.zonesText} onChange={(e) => setForm((p) => ({ ...p, zonesText: e.target.value }))} />
          <label className="flex items-center gap-2 text-sm text-ed-secondary cursor-pointer">
            <input type="checkbox" className="accent-[#C99A58]" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
            Active Shipping Method
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Method</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
