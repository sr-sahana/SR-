import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Image as ImageIcon } from 'lucide-react';
import { siteContentService } from '../../services/marketingAndSettingsService';
import { uploadImageAsset } from '../../services/storageService';
import { titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const EMPTY_CONTENT = {
  section_key: '',
  section_type: 'banner',
  title: '',
  subtitle: '',
  body: '',
  image_url: '',
  storage_path: '',
  cta_label: '',
  cta_link: '',
  display_order: 0,
  is_active: true,
};

export function AdminContentPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_CONTENT);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      setItems(await siteContentService.list());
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
    setForm(EMPTY_CONTENT);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      section_key: item.section_key,
      section_type: item.section_type,
      title: item.title || '',
      subtitle: item.subtitle || '',
      body: item.body || '',
      image_url: item.image_url || '',
      storage_path: item.storage_path || '',
      cta_label: item.cta_label || '',
      cta_link: item.cta_link || '',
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
      const { publicUrl, storagePath } = await uploadImageAsset(file, 'site-assets', 'banners');
      setForm((p) => ({ ...p, image_url: publicUrl, storage_path: storagePath }));
      toast.success('Banner image uploaded.');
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
      const payload = { ...form, display_order: Number(form.display_order || 0) };
      if (editing) await siteContentService.update(editing.id, payload);
      else await siteContentService.create(payload);
      toast.success('Content block saved.');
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
        title="Banners & Homepage Content"
        description="Manage announcement bars, fashion campaign heroes, Men/Women/Kids banners, and editorial blocks."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Content Block
          </Button>
        }
      />

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState icon={ImageIcon} title="No content blocks" description="Create homepage banners and editorial stories." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                {item.image_url && (
                  <img src={item.image_url} alt={item.title || item.section_key} className="w-full h-40 object-cover border-b border-ed-border" />
                )}
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge tone="gold">{titleCase(item.section_type)}</Badge>
                    <Badge tone={item.is_active ? 'success' : 'neutral'}>{item.is_active ? 'Active' : 'Hidden'}</Badge>
                  </div>
                  <div className="text-xs font-mono text-ed-muted mb-1">{item.section_key}</div>
                  <h3 className="font-serif text-lg text-ed-primary">{item.title || 'Untitled Section'}</h3>
                  {item.subtitle && <p className="text-xs text-ed-secondary mt-1">{item.subtitle}</p>}
                </div>
              </div>
              <div className="px-5 py-3 border-t border-ed-border flex items-center justify-between text-xs">
                <span className="text-ed-muted">Order: {item.display_order}</span>
                <div className="space-x-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(item)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      if (!window.confirm(`Delete ${item.section_key}?`)) return;
                      try {
                        await siteContentService.remove(item.id);
                        toast.success('Content block deleted.');
                        await load(false);
                      } catch (err) {
                        toast.error(err.message);
                      }
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit: ${editing.section_key}` : 'New Content Block'} maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Section Key" required placeholder="hero_autumn_edit" value={form.section_key} onChange={(e) => setForm((p) => ({ ...p, section_key: e.target.value }))} />
            <Select label="Section Type" value={form.section_type} onChange={(e) => setForm((p) => ({ ...p, section_type: e.target.value }))}>
              <option value="announcement">Announcement Bar</option>
              <option value="hero">Hero Campaign</option>
              <option value="collection_banner">Collection Banner</option>
              <option value="promo_banner">Promotional Banner</option>
              <option value="story">Brand Story</option>
              <option value="policy">Policy Section</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <Input label="Headline / Title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          <Input label="Subtitle" value={form.subtitle} onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))} />
          <Textarea label="Body Copy" value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="CTA Button Label" placeholder="Explore Collection" value={form.cta_label} onChange={(e) => setForm((p) => ({ ...p, cta_label: e.target.value }))} />
            <Input label="CTA Link" placeholder="/shop" value={form.cta_link} onChange={(e) => setForm((p) => ({ ...p, cta_link: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">Banner / Editorial Image</label>
            <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} className="text-xs text-ed-secondary" />
            {form.image_url && <img src={form.image_url} alt="Preview" className="mt-2 h-24 rounded-lg border border-ed-border object-cover" />}
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input label="Display Order" type="number" value={form.display_order} onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))} />
            <label className="flex items-center gap-2 text-sm text-ed-secondary mt-5 cursor-pointer">
              <input type="checkbox" className="accent-[#C99A58]" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={uploading || saving}>Save Block</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
