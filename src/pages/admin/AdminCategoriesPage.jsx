import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, FolderTree } from 'lucide-react';
import { categoriesService } from '../../services/catalogService';
import { uploadImageAsset } from '../../services/storageService';
import { slugify, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const EMPTY_FORM = {
  name: '',
  slug: '',
  department: 'men',
  parent_id: '',
  description: '',
  image_url: '',
  storage_path: '',
  display_order: 0,
  is_active: true,
};

function getDescendantIds(rootId, categories) {
  const descendants = new Set();
  const queue = [rootId];
  while (queue.length > 0) {
    const currentId = queue.shift();
    for (const cat of categories) {
      if (cat.parent_id === currentId && !descendants.has(cat.id)) {
        descendants.add(cat.id);
        queue.push(cat.id);
      }
    }
  }
  return descendants;
}

export function AdminCategoriesPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await categoriesService.list());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const parentMap = new Map(items.map((c) => [c.id, c.name]));
  const filtered = deptFilter === 'all' ? items : items.filter((c) => c.department === deptFilter);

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
      department: item.department,
      parent_id: item.parent_id || '',
      description: item.description || '',
      image_url: item.image_url || '',
      storage_path: item.storage_path || '',
      display_order: item.display_order ?? 0,
      is_active: item.is_active,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl, storagePath } = await uploadImageAsset(file, 'site-assets', 'categories');
      setForm((p) => ({ ...p, image_url: publicUrl, storage_path: storagePath }));
      toast.success('Category image uploaded.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editing && form.parent_id) {
      const blockedIds = new Set([editing.id, ...getDescendantIds(editing.id, items)]);
      if (blockedIds.has(form.parent_id)) {
        toast.error('Cannot assign a category to itself or one of its descendants.');
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug || slugify(form.name),
        parent_id: form.parent_id || null,
        display_order: Number(form.display_order || 0),
      };
      if (editing) {
        await categoriesService.update(editing.id, payload);
        toast.success('Category updated.');
      } else {
        await categoriesService.create(payload);
        toast.success('Category created.');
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
    if (!window.confirm(`Delete category "${item.name}"? Categories linked to products cannot be deleted.`)) return;
    try {
      await categoriesService.remove(item.id);
      toast.success('Category deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories & Subcategories"
        description="Configure Men, Women, and Kids departments plus dynamic clothing subcategories."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Category
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {['all', 'men', 'women', 'kids', 'unisex'].map((dept) => (
          <button
            key={dept}
            type="button"
            onClick={() => setDeptFilter(dept)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              deptFilter === dept
                ? 'bg-ed-accent text-ed-canvas border-ed-accent-light font-semibold'
                : 'bg-ed-surface text-ed-secondary border-ed-border hover:text-ed-primary'
            }`}
          >
            {titleCase(dept)}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState icon={FolderTree} title="No categories found" description="Create clothing categories and subcategories." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Category</th>
                  <th className="py-3 px-4 text-left">Department</th>
                  <th className="py-3 px-4 text-left">Parent</th>
                  <th className="py-3 px-4 text-left">Order</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-ed-surface-raised/60">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {c.image_url && (
                          <img src={c.image_url} alt={c.name} className="w-9 h-9 rounded-lg object-cover border border-ed-border" />
                        )}
                        <div>
                          <div className="font-medium text-ed-primary">{c.name}</div>
                          <div className="text-xs text-ed-muted font-mono">/{c.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4"><Badge tone="gold">{titleCase(c.department)}</Badge></td>
                    <td className="py-3 px-4 text-xs text-ed-secondary">{c.parent_id ? parentMap.get(c.parent_id) || '—' : 'Top Level'}</td>
                    <td className="py-3 px-4 tabular-nums text-ed-primary">{c.display_order}</td>
                    <td className="py-3 px-4">
                      <Badge tone={c.is_active ? 'success' : 'neutral'}>{c.is_active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(c)} aria-label={`Delete ${c.name}`}>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'New Category'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Category Name"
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
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Department"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            >
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="kids">Kids</option>
              <option value="unisex">Unisex</option>
            </Select>
            <Select
              label="Parent Category (Optional)"
              value={form.parent_id}
              onChange={(e) => setForm((p) => ({ ...p, parent_id: e.target.value }))}
            >
              <option value="">None (Top Level)</option>
              {(() => {
                const blockedIds = editing
                  ? new Set([editing.id, ...getDescendantIds(editing.id, items)])
                  : new Set();
                return items
                  .filter((c) => !blockedIds.has(c.id))
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({titleCase(c.department)})</option>
                  ));
              })()}
            </Select>
          </div>
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">Category Image</label>
            <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} className="text-xs text-ed-secondary" />
            {form.image_url && <img src={form.image_url} alt="Preview" className="mt-2 h-16 rounded-lg border border-ed-border object-cover" />}
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input
              label="Display Order"
              type="number"
              value={form.display_order}
              onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))}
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
            <Button type="submit" variant="primary" loading={saving || uploading}>Save Category</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
