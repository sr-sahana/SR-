import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { coloursService, sizesService } from '../../services/catalogService';
import { titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function AdminAttributesPage() {
  const toast = useToast();
  const [sizes, setSizes] = useState([]);
  const [colours, setColours] = useState([]);
  const [loading, setLoading] = useState(true);

  const [sizeModal, setSizeModal] = useState(false);
  const [editSize, setEditSize] = useState(null);
  const [sizeForm, setSizeForm] = useState({ code: '', label: '', department: 'all', chest: '', waist: '', length: '', sort_order: 0, is_active: true });

  const [colourModal, setColourModal] = useState(false);
  const [editColour, setEditColour] = useState(null);
  const [colourForm, setColourForm] = useState({ name: '', hex_code: '#171717', sort_order: 0, is_active: true });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [s, c] = await Promise.all([sizesService.list(), coloursService.list()]);
      setSizes(s || []);
      setColours(c || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load(true);
  }, [load]);

  const openSizeModal = (s = null) => {
    setEditSize(s);
    const m = s?.measurements || {};
    setSizeForm(
      s
        ? {
            code: s.code,
            label: s.label,
            department: s.department,
            chest: m.chest || '',
            waist: m.waist || '',
            length: m.length || '',
            sort_order: s.sort_order ?? 0,
            is_active: s.is_active,
          }
        : { code: '', label: '', department: 'all', chest: '', waist: '', length: '', sort_order: 0, is_active: true }
    );
    setSizeModal(true);
  };

  const saveSize = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: sizeForm.code.trim().toUpperCase(),
        label: sizeForm.label.trim(),
        department: sizeForm.department,
        measurements: {
          ...(sizeForm.chest ? { chest: sizeForm.chest } : {}),
          ...(sizeForm.waist ? { waist: sizeForm.waist } : {}),
          ...(sizeForm.length ? { length: sizeForm.length } : {}),
        },
        sort_order: Number(sizeForm.sort_order || 0),
        is_active: sizeForm.is_active,
      };
      if (editSize) await sizesService.update(editSize.id, payload);
      else await sizesService.create(payload);
      toast.success('Size saved.');
      setSizeModal(false);
      await load(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openColourModal = (c = null) => {
    setEditColour(c);
    setColourForm(
      c
        ? { name: c.name, hex_code: c.hex_code, sort_order: c.sort_order ?? 0, is_active: c.is_active }
        : { name: '', hex_code: '#171717', sort_order: 0, is_active: true }
    );
    setColourModal(true);
  };

  const saveColour = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: colourForm.name.trim(),
        hex_code: colourForm.hex_code.trim(),
        sort_order: Number(colourForm.sort_order || 0),
        is_active: colourForm.is_active,
      };
      if (editColour) await coloursService.update(editColour.id, payload);
      else await coloursService.create(payload);
      toast.success('Colour saved.');
      setColourModal(false);
      await load(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Sizes, Size Charts & Colours"
        description="Configure garment sizes, size-chart measurements, and fabric colour swatches."
      />

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-xl text-ed-primary">Sizes & Size Chart Measurements</h2>
          <Button variant="gold" size="sm" onClick={() => openSizeModal()}>
            <Plus className="w-4 h-4" /> Add Size
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
              <tr>
                <th className="py-2.5 px-3 text-left">Code</th>
                <th className="py-2.5 px-3 text-left">Label</th>
                <th className="py-2.5 px-3 text-left">Department</th>
                <th className="py-2.5 px-3 text-left">Size Chart (Chest / Waist / Length)</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ed-border/70">
              {sizes.map((s) => (
                <tr key={s.id} className="hover:bg-ed-surface-raised/60">
                  <td className="py-2.5 px-3 font-mono font-semibold text-ed-primary">{s.code}</td>
                  <td className="py-2.5 px-3 text-ed-secondary">{s.label}</td>
                  <td className="py-2.5 px-3"><Badge tone="gold">{titleCase(s.department)}</Badge></td>
                  <td className="py-2.5 px-3 text-xs text-ed-muted">
                    {[s.measurements?.chest && `Chest: ${s.measurements.chest}`, s.measurements?.waist && `Waist: ${s.measurements.waist}`, s.measurements?.length && `Len: ${s.measurements.length}`]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </td>
                  <td className="py-2.5 px-3"><Badge tone={s.is_active ? 'success' : 'neutral'}>{s.is_active ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="py-2.5 px-3 text-right space-x-1">
                    <Button variant="ghost" size="sm" onClick={() => openSizeModal(s)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="sm" onClick={async () => { if (window.confirm(`Delete size ${s.code}?`)) { try { await sizesService.remove(s.id); toast.success('Size deleted.'); await load(false); } catch (err) { toast.error(err.message); } } }}>
                      <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-xl text-ed-primary">Fabric Colours</h2>
          <Button variant="gold" size="sm" onClick={() => openColourModal()}>
            <Plus className="w-4 h-4" /> Add Colour
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {colours.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl border border-ed-border bg-ed-surface-raised p-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full border border-ed-border-strong shrink-0" style={{ backgroundColor: c.hex_code }} />
                <div>
                  <div className="font-medium text-sm text-ed-primary">{c.name}</div>
                  <div className="text-xs font-mono text-ed-muted">{c.hex_code}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Badge tone={c.is_active ? 'success' : 'neutral'}>{c.is_active ? 'Active' : 'Off'}</Badge>
                <Button variant="ghost" size="sm" onClick={() => openColourModal(c)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={async () => { if (window.confirm(`Delete colour ${c.name}?`)) { try { await coloursService.remove(c.id); toast.success('Colour deleted.'); await load(false); } catch (err) { toast.error(err.message); } } }}>
                  <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={sizeModal} onClose={() => setSizeModal(false)} title={editSize ? 'Edit Size' : 'Add Size'}>
        <form onSubmit={saveSize} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Code" required placeholder="M" value={sizeForm.code} onChange={(e) => setSizeForm((p) => ({ ...p, code: e.target.value }))} />
            <Input label="Label" required placeholder="Medium" value={sizeForm.label} onChange={(e) => setSizeForm((p) => ({ ...p, label: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Department" value={sizeForm.department} onChange={(e) => setSizeForm((p) => ({ ...p, department: e.target.value }))}>
              <option value="all">All</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="kids">Kids</option>
            </Select>
            <Input label="Sort Order" type="number" value={sizeForm.sort_order} onChange={(e) => setSizeForm((p) => ({ ...p, sort_order: e.target.value }))} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Chest (in/cm)" placeholder='40"' value={sizeForm.chest} onChange={(e) => setSizeForm((p) => ({ ...p, chest: e.target.value }))} />
            <Input label="Waist (in/cm)" placeholder='32"' value={sizeForm.waist} onChange={(e) => setSizeForm((p) => ({ ...p, waist: e.target.value }))} />
            <Input label="Length (in/cm)" placeholder='28"' value={sizeForm.length} onChange={(e) => setSizeForm((p) => ({ ...p, length: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm text-ed-secondary cursor-pointer">
            <input type="checkbox" className="accent-[#C99A58]" checked={sizeForm.is_active} onChange={(e) => setSizeForm((p) => ({ ...p, is_active: e.target.checked }))} />
            Active
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSizeModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Size</Button>
          </div>
        </form>
      </Modal>

      <Modal open={colourModal} onClose={() => setColourModal(false)} title={editColour ? 'Edit Colour' : 'Add Colour'}>
        <form onSubmit={saveColour} className="space-y-4">
          <Input label="Colour Name" required placeholder="Onyx Black" value={colourForm.name} onChange={(e) => setColourForm((p) => ({ ...p, name: e.target.value }))} />
          <div className="flex items-end gap-3">
            <Input label="Hex Code" required value={colourForm.hex_code} onChange={(e) => setColourForm((p) => ({ ...p, hex_code: e.target.value }))} className="flex-1" />
            <input
              type="color"
              value={/^#[0-9A-Fa-f]{6}$/.test(colourForm.hex_code) ? colourForm.hex_code : '#171717'}
              onChange={(e) => setColourForm((p) => ({ ...p, hex_code: e.target.value.toUpperCase() }))}
              className="h-10 w-14 rounded-xl border border-ed-border bg-ed-surface-raised cursor-pointer"
              aria-label="Pick colour swatch"
            />
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input label="Sort Order" type="number" value={colourForm.sort_order} onChange={(e) => setColourForm((p) => ({ ...p, sort_order: e.target.value }))} />
            <label className="flex items-center gap-2 text-sm text-ed-secondary mt-5 cursor-pointer">
              <input type="checkbox" className="accent-[#C99A58]" checked={colourForm.is_active} onChange={(e) => setColourForm((p) => ({ ...p, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setColourModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Colour</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
