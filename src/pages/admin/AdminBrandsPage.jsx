import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Sparkles } from 'lucide-react';
import { brandLinesService } from '../../services/catalogService';
import { uploadImageAsset, deleteImageAsset } from '../../services/storageService';
import { slugify } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  logo_url: '',
  storage_path: '',
  sort_order: 0,
  is_active: true,
};

export function AdminBrandsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await brandLinesService.list());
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

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      slug: item.slug,
      description: item.description || '',
      logo_url: item.logo_url || '',
      storage_path: item.storage_path || '',
      sort_order: item.sort_order ?? 0,
      is_active: item.is_active,
    });
    setModalOpen(true);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl, storagePath } = await uploadImageAsset(file, 'site-assets', 'brand-lines');
      setForm((prev) => ({ ...prev, logo_url: publicUrl, storage_path: storagePath }));
      toast.success('Brand line logo uploaded.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || slugify(form.name),
        sort_order: Number(form.sort_order || 0),
      };
      if (editing) {
        await brandLinesService.update(editing.id, payload);
        toast.success('House line updated.');
      } else {
        await brandLinesService.create(payload);
        toast.success('House line created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete house line "${item.name}"?`)) return;
    try {
      if (item.storage_path) await deleteImageAsset('site-assets', item.storage_path);
      await brandLinesService.remove(item.id);
      toast.success('House line deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="House Lines & Brand Labels"
        description="Single-brand sub-collections under SR Clothing (e.g., SR Signature, SR Essentials)."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add House Line
          </Button>
        }
      />

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No house lines configured"
          description="Create collection lines for SR Clothing garments."
          action={<Button variant="primary" onClick={openCreate}>Create First Line</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {item.logo_url ? (
                      <img src={item.logo_url} alt={item.name} className="w-12 h-12 rounded-xl object-cover border border-ed-border" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-ed-surface-raised border border-ed-border flex items-center justify-center font-serif font-bold text-ed-accent-light">
                        SR
                      </div>
                    )}
                    <div>
                      <h3 className="font-serif text-lg text-ed-primary">{item.name}</h3>
                      <p className="text-xs text-ed-muted font-mono">/{item.slug}</p>
                    </div>
                  </div>
                  <Badge tone={item.is_active ? 'success' : 'neutral'}>
                    {item.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-xs text-ed-secondary mt-3 line-clamp-2">{item.description || 'No description provided.'}</p>
              </div>
              <div className="flex items-center justify-between border-t border-ed-border mt-4 pt-3 text-xs">
                <span className="text-ed-muted">Order: {item.sort_order}</span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(item)} aria-label={`Delete ${item.name}`}>
                    <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit House Line' : 'New House Line'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Line Name"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value, slug: editing ? p.slug : slugify(e.target.value) }))}
          />
          <Input
            label="Slug"
            required
            value={form.slug}
            onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
          />
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">Line Emblem / Image</label>
            <input type="file" accept="image/*" onChange={handleLogoUpload} disabled={uploading} className="text-xs text-ed-secondary" />
            {form.logo_url && <img src={form.logo_url} alt="Preview" className="mt-2 h-16 rounded-lg border border-ed-border object-cover" />}
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input
              label="Sort Order"
              type="number"
              value={form.sort_order}
              onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))}
            />
            <label className="flex items-center gap-2 text-sm text-ed-secondary mt-5 cursor-pointer">
              <input
                type="checkbox"
                className="accent-[#C99A58]"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving || uploading}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
