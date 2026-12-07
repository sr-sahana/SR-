import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Image as ImageIcon, Layers, Archive, Package, Star, Eye, ArrowLeft, ArrowRight } from 'lucide-react';
import { productService } from '../../services/productService';
import {
  brandLinesService,
  categoriesService,
  coloursService,
  sizesService,
  suppliersService,
} from '../../services/catalogService';
import { calculateDiscountPercent, formatDate, formatINR, slugify, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

const PAGE_SIZE = 10;

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  base_sku: '',
  description: '',
  brand_line_id: '',
  category_id: '',
  supplier_id: '',
  department: 'men',
  fabric: '',
  fit: '',
  pattern: '',
  care_instructions: '',
  size_chart_notes: '',
  hsn_code: '',
  mrp_price: '',
  selling_price: '',
  tax_rate_override: '',
  is_featured: false,
  is_new_arrival: false,
  is_best_seller: false,
  status: 'draft',
};

export function AdminProductsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brandLines, setBrandLines] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [colours, setColours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkWorking, setBulkWorking] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);

  const [mediaProduct, setMediaProduct] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageColourId, setImageColourId] = useState('');

  const [variantProduct, setVariantProduct] = useState(null);
  const [savingVariant, setSavingVariant] = useState(false);
  const [variantForm, setVariantForm] = useState({
    size_id: '',
    colour_id: '',
    sku: '',
    stock_quantity: 0,
    low_stock_threshold: 5,
    price_override: '',
    mrp_override: '',
    is_active: true,
  });

  const loadAll = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [prods, cats, brands, sups, szs, cols] = await Promise.all([
        productService.listProducts(),
        categoriesService.list(),
        brandLinesService.list(),
        suppliersService.list(),
        sizesService.list(),
        coloursService.list(),
      ]);
      setProducts(prods || []);
      setCategories(cats || []);
      setBrandLines(brands || []);
      setSuppliers(sups || []);
      setSizes(szs || []);
      setColours(cols || []);

      setMediaProduct((prev) => (prev ? (prods || []).find((p) => p.id === prev.id) || null : null));
      setVariantProduct((prev) => (prev ? (prods || []).find((p) => p.id === prev.id) || null : null));
      setDetailProduct((prev) => (prev ? (prods || []).find((p) => p.id === prev.id) || null : null));
    } catch (err) {
      toast.error(err.message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll(true);
  }, [loadAll]);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearch(qParam);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!loading && searchParams.get('new') === '1') {
      setEditingProduct(null);
      setForm({
        ...EMPTY_PRODUCT,
        category_id: categories[0]?.id || '',
        brand_line_id: brandLines[0]?.id || '',
      });
      setProductModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [loading, searchParams, setSearchParams, categories, brandLines]);

  const openCreate = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_PRODUCT,
      category_id: categories[0]?.id || '',
      brand_line_id: brandLines[0]?.id || '',
    });
    setProductModal(true);
  };

  const openEdit = (p) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      slug: p.slug,
      base_sku: p.base_sku,
      description: p.description || '',
      brand_line_id: p.brand_line_id || '',
      category_id: p.category_id || '',
      supplier_id: p.supplier_id || '',
      department: p.department,
      fabric: p.fabric || '',
      fit: p.fit || '',
      pattern: p.pattern || '',
      care_instructions: p.care_instructions || '',
      size_chart_notes: p.size_chart_notes || '',
      hsn_code: p.hsn_code || '',
      mrp_price: p.mrp_price ?? '',
      selling_price: p.selling_price ?? '',
      tax_rate_override: p.tax_rate_override ?? '',
      is_featured: Boolean(p.is_featured),
      is_new_arrival: Boolean(p.is_new_arrival),
      is_best_seller: Boolean(p.is_best_seller),
      status: p.status,
    });
    setProductModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (Number(form.selling_price) < 0 || (form.mrp_price !== '' && Number(form.mrp_price) < 0)) {
      toast.error('Prices cannot be negative.');
      return;
    }
    if (form.mrp_price !== '' && Number(form.mrp_price) < Number(form.selling_price)) {
      toast.error('MRP cannot be lower than Selling Price.');
      return;
    }
    if (form.status === 'active' && (!form.category_id || !form.description.trim() || Number(form.selling_price) <= 0)) {
      toast.error('Active products require a category, description, and positive selling price.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || slugify(form.name),
        base_sku: form.base_sku.trim().toUpperCase(),
        description: form.description,
        brand_line_id: form.brand_line_id || null,
        category_id: form.category_id,
        supplier_id: form.supplier_id || null,
        department: form.department,
        fabric: form.fabric || null,
        fit: form.fit || null,
        pattern: form.pattern || null,
        care_instructions: form.care_instructions || null,
        size_chart_notes: form.size_chart_notes || null,
        hsn_code: form.hsn_code || null,
        mrp_price: form.mrp_price !== '' ? Number(form.mrp_price) : null,
        selling_price: Number(form.selling_price),
        tax_rate_override: form.tax_rate_override !== '' ? Number(form.tax_rate_override) : null,
        is_featured: form.is_featured,
        is_new_arrival: form.is_new_arrival,
        is_best_seller: form.is_best_seller,
        status: form.status,
      };
      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, payload);
        toast.success('Product updated.');
      } else {
        await productService.createProduct(payload);
        toast.success('Product created. Add images and Size × Colour variants next.');
      }
      setProductModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !mediaProduct) return;
    setUploadingImage(true);
    try {
      const existingCount = mediaProduct.images?.length || 0;
      for (let i = 0; i < files.length; i += 1) {
        await productService.uploadProductImage(mediaProduct.id, files[i], {
          colourId: imageColourId || null,
          isPrimary: existingCount === 0 && i === 0,
          sortOrder: existingCount + i,
        });
      }
      toast.success(`Uploaded ${files.length} image(s).`);
      await loadAll(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddVariant = async (e) => {
    e.preventDefault();
    if (!variantProduct) return;
    setSavingVariant(true);
    try {
      const sizeObj = sizes.find((s) => s.id === variantForm.size_id);
      const colObj = colours.find((c) => c.id === variantForm.colour_id);
      const autoSku = `${variantProduct.base_sku}-${sizeObj?.code || 'SZ'}-${(colObj?.name || 'COL').slice(0, 3).toUpperCase()}`;

      await productService.createVariant({
        product_id: variantProduct.id,
        size_id: variantForm.size_id,
        colour_id: variantForm.colour_id,
        sku: (variantForm.sku || autoSku).trim().toUpperCase(),
        stock_quantity: Number(variantForm.stock_quantity || 0),
        low_stock_threshold: Number(variantForm.low_stock_threshold || 5),
        price_override: variantForm.price_override !== '' ? Number(variantForm.price_override) : null,
        mrp_override: variantForm.mrp_override !== '' ? Number(variantForm.mrp_override) : null,
        is_active: variantForm.is_active,
      });
      toast.success('Variant added.');
      setVariantForm((p) => ({ ...p, sku: '' }));
      await loadAll(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingVariant(false);
    }
  };

  const filtered = products.filter((p) => {
    const matchesDept = deptFilter === 'all' || p.department === deptFilter;
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.base_sku.toLowerCase().includes(q) ||
      (p.fabric || '').toLowerCase().includes(q);
    return matchesDept && matchesStatus && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const discountPreview = calculateDiscountPercent(form.mrp_price, form.selling_price);
  const allPageSelected = paginated.length > 0 && paginated.every((p) => selectedIds.includes(p.id));

  const toggleSelectAllPage = () => {
    const pageIds = paginated.map((p) => p.id);
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkStatus = async (nextStatus) => {
    if (selectedIds.length === 0) return;
    if (nextStatus === 'active') {
      const selectedProducts = products.filter((p) => selectedIds.includes(p.id));
      const invalid = selectedProducts.find(
        (p) => !p.category_id || !String(p.description || '').trim() || Number(p.selling_price) <= 0
      );
      if (invalid) {
        toast.error(`Cannot activate "${invalid.name}": category, description, and selling price > 0 are required.`);
        return;
      }
    }
    setBulkWorking(true);
    try {
      await productService.bulkUpdateProductStatus(selectedIds, nextStatus);
      toast.success(`${selectedIds.length} product(s) marked ${titleCase(nextStatus)}.`);
      setSelectedIds([]);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkWorking(false);
    }
  };

  const handleMoveImage = async (images, index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    try {
      await productService.reorderProductImages(reordered);
      toast.success('Gallery order updated.');
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products, Pricing & Variants"
        description="Manage SR Clothing garments, MRP/discounts, multiple images, and Size × Colour SKUs."
        actions={
          <Button variant="gold" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Clothing Product
          </Button>
        }
      />

      <Card className="p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <input
            type="search"
            placeholder="Search by product name, base SKU, or fabric..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full sm:max-w-sm rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by product status"
            className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary focus:border-ed-accent-light focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'men', 'women', 'kids', 'unisex'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDeptFilter(d);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                deptFilter === d
                  ? 'bg-ed-accent text-ed-canvas border-ed-accent-light font-semibold'
                  : 'bg-ed-surface-raised text-ed-secondary border-ed-border hover:text-ed-primary'
              }`}
            >
              {titleCase(d)}
            </button>
          ))}
        </div>
      </Card>

      {selectedIds.length > 0 && (
        <Card className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-ed-accent/40 bg-ed-accent/10">
          <div className="text-xs font-medium text-ed-primary tabular-nums">
            {selectedIds.length} product{selectedIds.length === 1 ? '' : 's'} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary" disabled={bulkWorking} onClick={() => handleBulkStatus('active')}>
              Activate Selected
            </Button>
            <Button size="sm" variant="secondary" disabled={bulkWorking} onClick={() => handleBulkStatus('draft')}>
              Move to Draft
            </Button>
            <Button size="sm" variant="secondary" disabled={bulkWorking} onClick={() => handleBulkStatus('archived')}>
              Archive Selected
            </Button>
            <Button size="sm" variant="ghost" disabled={bulkWorking} onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Add your first SR Clothing garment to manage photos, pricing, and Size × Colour stock."
          action={<Button variant="primary" onClick={openCreate}>Add Product</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 w-10 text-left">
                    <input
                      type="checkbox"
                      aria-label="Select all products on page"
                      checked={allPageSelected}
                      onChange={toggleSelectAllPage}
                      className="accent-[#C99A58] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 text-left">Product</th>
                  <th className="py-3 px-4 text-left">Category / Line</th>
                  <th className="py-3 px-4 text-left">Pricing (MRP / Sell)</th>
                  <th className="py-3 px-4 text-left">Variants & Stock</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {paginated.map((p) => {
                  const primaryImg = p.images?.find((i) => i.is_primary) || p.images?.[0];
                  const totalStock = (p.variants || []).reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0);
                  const disc = calculateDiscountPercent(p.mrp_price, p.selling_price);
                  const checked = selectedIds.includes(p.id);

                  return (
                    <tr key={p.id} className={`hover:bg-ed-surface-raised/60 ${checked ? 'bg-ed-accent/5' : ''}`}>
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={checked}
                          onChange={() => toggleSelectOne(p.id)}
                          className="accent-[#C99A58] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {primaryImg ? (
                            <img src={primaryImg.image_url} alt={p.name} className="w-12 h-14 rounded-lg object-cover border border-ed-border shrink-0" />
                          ) : (
                            <div className="w-12 h-14 rounded-lg bg-ed-surface-raised border border-ed-border flex items-center justify-center text-[10px] text-ed-muted shrink-0">
                              No Img
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-ed-primary">{p.name}</div>
                            <div className="text-xs font-mono text-ed-muted">{p.base_sku}</div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {p.is_featured && <Badge tone="gold">Featured</Badge>}
                              {p.is_new_arrival && <Badge tone="info">New</Badge>}
                              {p.is_best_seller && <Badge tone="dark">Best Seller</Badge>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-medium text-ed-primary">{p.category?.name || '—'}</div>
                        <div className="text-ed-muted">{titleCase(p.department)} · {p.brand_line?.name || 'SR Clothing'}</div>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <div className="font-semibold text-ed-primary">{formatINR(p.selling_price)}</div>
                        {p.mrp_price && (
                          <div className="text-xs text-ed-muted">
                            <span className="line-through">{formatINR(p.mrp_price)}</span>
                            {disc > 0 && <span className="ml-1 text-ed-success font-semibold">({disc}% off)</span>}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums">
                        <div className="text-ed-primary">{p.variants?.length || 0} variants</div>
                        <div className="text-ed-muted">{totalStock} units in stock</div>
                      </td>
                      <td className="py-3 px-4"><StatusBadge status={p.status} /></td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailProduct(p)} title="View Details">
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setMediaProduct(p)} title="Manage Images">
                          <ImageIcon className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setVariantProduct(p)} title="Size & Colour Variants">
                          <Layers className="w-3.5 h-3.5 text-ed-accent-light" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)} title="Edit Product">
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        {p.status !== 'archived' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                await productService.archiveProduct(p.id);
                                toast.success('Product archived.');
                                await loadAll(false);
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                            title="Archive Product"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            if (!window.confirm(`Permanently delete "${p.name}"?`)) return;
                            try {
                              await productService.deleteProduct(p.id);
                              toast.success('Product deleted.');
                              loadAll();
                            } catch (err) {
                              toast.error(err.message);
                            }
                          }}
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-ed-border text-xs text-ed-secondary">
              <span className="tabular-nums">Page {safePage} of {totalPages} ({filtered.length} products)</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Product View Details Modal */}
      <Modal
        open={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name || 'Product Details'}
        subtitle={`SKU: ${detailProduct?.base_sku || ''} · Created ${formatDate(detailProduct?.created_at)}`}
      >
        {detailProduct && (
          <div className="space-y-4 text-xs text-ed-secondary">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={detailProduct.status} />
              <Badge tone="gold">{titleCase(detailProduct.department)}</Badge>
              {detailProduct.category?.name && <Badge>{detailProduct.category.name}</Badge>}
              {detailProduct.brand_line?.name && <Badge>{detailProduct.brand_line.name}</Badge>}
            </div>
            <p className="text-sm text-ed-primary leading-relaxed">{detailProduct.description || 'No description.'}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <span className="text-ed-muted block">Selling Price</span>
                <strong className="text-ed-primary text-sm tabular-nums">{formatINR(detailProduct.selling_price)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <span className="text-ed-muted block">MRP</span>
                <strong className="text-ed-primary text-sm tabular-nums">{detailProduct.mrp_price ? formatINR(detailProduct.mrp_price) : '—'}</strong>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <span className="text-ed-muted block">Supplier</span>
                <strong className="text-ed-primary">{detailProduct.supplier?.name || '—'}</strong>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <span className="text-ed-muted block">Fabric / Fit</span>
                <strong className="text-ed-primary">{detailProduct.fabric || '—'} / {detailProduct.fit || '—'}</strong>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <span className="text-ed-muted block">HSN Code</span>
                <strong className="text-ed-primary tabular-nums">{detailProduct.hsn_code || '—'}</strong>
              </div>
              <div className="p-3 rounded-xl bg-ed-surface-raised border border-ed-border">
                <span className="text-ed-muted block">Images / Variants</span>
                <strong className="text-ed-primary tabular-nums">{detailProduct.images?.length || 0} / {detailProduct.variants?.length || 0}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Product Create / Edit Modal */}
      <Modal
        open={productModal}
        onClose={() => setProductModal(false)}
        title={editingProduct ? `Edit: ${editingProduct.name}` : 'New Clothing Product'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Product Name"
              required
              placeholder="Tailored Linen Blend Shirt"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value, slug: editingProduct ? p.slug : slugify(e.target.value) }))}
            />
            <Input
              label="Base SKU"
              required
              placeholder="SR-M-SHIRT-001"
              value={form.base_sku}
              onChange={(e) => setForm((p) => ({ ...p, base_sku: e.target.value.toUpperCase() }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="URL Slug" required value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))} />
            <Select label="Department" value={form.department} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}>
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="kids">Kids</option>
              <option value="unisex">Unisex</option>
            </Select>
            <Select label="Category" required value={form.category_id} onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}>
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({titleCase(c.department)})</option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="House Line" value={form.brand_line_id} onChange={(e) => setForm((p) => ({ ...p, brand_line_id: e.target.value }))}>
              <option value="">SR Clothing (Default)</option>
              {brandLines.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
            <Select label="Supplier / Dealer" value={form.supplier_id} onChange={(e) => setForm((p) => ({ ...p, supplier_id: e.target.value }))}>
              <option value="">None Assigned</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </Select>
          </div>

          <Textarea label="Garment Description" required value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Fabric" placeholder="100% Combed Cotton" value={form.fabric} onChange={(e) => setForm((p) => ({ ...p, fabric: e.target.value }))} />
            <Input label="Fit" placeholder="Tailored / Slim / Relaxed" value={form.fit} onChange={(e) => setForm((p) => ({ ...p, fit: e.target.value }))} />
            <Input label="Pattern" placeholder="Solid / Striped" value={form.pattern} onChange={(e) => setForm((p) => ({ ...p, pattern: e.target.value }))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Care Instructions" placeholder="Cold gentle wash, steam iron" value={form.care_instructions} onChange={(e) => setForm((p) => ({ ...p, care_instructions: e.target.value }))} />
            <Input label="Size Chart Notes" placeholder="Model is 6ft wearing size M" value={form.size_chart_notes} onChange={(e) => setForm((p) => ({ ...p, size_chart_notes: e.target.value }))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <Input label="MRP (INR)" type="number" step="0.01" min="0" value={form.mrp_price} onChange={(e) => setForm((p) => ({ ...p, mrp_price: e.target.value }))} />
            <Input
              label="Selling Price (INR)"
              type="number"
              step="0.01"
              min="0"
              required
              hint={discountPreview > 0 ? `${discountPreview}% genuine discount` : undefined}
              value={form.selling_price}
              onChange={(e) => setForm((p) => ({ ...p, selling_price: e.target.value }))}
            />
            <Input label="HSN Code (Optional)" placeholder="6205" value={form.hsn_code} onChange={(e) => setForm((p) => ({ ...p, hsn_code: e.target.value }))} />
            <Input label="Tax % Override" type="number" step="0.01" min="0" max="100" value={form.tax_rate_override} onChange={(e) => setForm((p) => ({ ...p, tax_rate_override: e.target.value }))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
            <Select label="Publication Status" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
              <option value="draft">Draft</option>
              <option value="active">Active (Visible in Storefront)</option>
              <option value="archived">Archived</option>
            </Select>
            <div className="flex flex-wrap gap-4 pt-4 text-sm text-ed-secondary">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" className="accent-[#C99A58]" checked={form.is_featured} onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))} />
                Featured
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" className="accent-[#C99A58]" checked={form.is_new_arrival} onChange={(e) => setForm((p) => ({ ...p, is_new_arrival: e.target.checked }))} />
                New Arrival
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" className="accent-[#C99A58]" checked={form.is_best_seller} onChange={(e) => setForm((p) => ({ ...p, is_best_seller: e.target.checked }))} />
                Best Seller
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-ed-border">
            <Button variant="secondary" onClick={() => setProductModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Save Product</Button>
          </div>
        </form>
      </Modal>

      {/* Multi-Image Manager Modal */}
      <Modal
        open={Boolean(mediaProduct)}
        onClose={() => setMediaProduct(null)}
        title={`Gallery: ${mediaProduct?.name || ''}`}
        subtitle="Upload JPEG/PNG/WebP/AVIF images (max 5 MB) to Supabase Storage."
        maxWidth="max-w-3xl"
      >
        {mediaProduct && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-3 items-end rounded-xl bg-ed-surface-raised p-4 border border-ed-border">
              <Select
                label="Link to Colour (Optional)"
                value={imageColourId}
                onChange={(e) => setImageColourId(e.target.value)}
                className="sm:w-56"
              >
                <option value="">All / General</option>
                {colours.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <div className="flex-1">
                <label className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">Upload Product Photos</label>
                <input type="file" multiple accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} className="text-xs text-ed-secondary" />
              </div>
              {uploadingImage && <span className="text-xs text-ed-accent-light font-medium">Uploading...</span>}
            </div>

            {(mediaProduct.images || []).length === 0 ? (
              <p className="text-sm text-ed-muted text-center py-6">No images uploaded yet.</p>
            ) : (
              (() => {
                const sortedImages = [...(mediaProduct.images || [])].sort(
                  (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
                );
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {sortedImages.map((img, idx) => (
                      <div key={img.id} className="rounded-xl border border-ed-border overflow-hidden bg-ed-surface-raised relative">
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-ed-canvas/85 border border-ed-border text-[10px] font-medium text-ed-primary tabular-nums">
                          #{idx + 1}
                        </span>
                        <img src={img.image_url} alt={img.alt_text || mediaProduct.name} className="w-full h-44 object-cover" />
                        <div className="p-2.5 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await productService.setPrimaryImage(mediaProduct.id, img.id);
                                  toast.success('Primary image updated.');
                                  await loadAll(false);
                                } catch (err) {
                                  toast.error(err.message);
                                }
                              }}
                              className={`inline-flex items-center gap-1 font-medium ${img.is_primary ? 'text-ed-accent-light' : 'text-ed-muted hover:text-ed-primary'}`}
                            >
                              <Star className={`w-3.5 h-3.5 ${img.is_primary ? 'fill-ed-accent text-ed-accent-light' : ''}`} />
                              {img.is_primary ? 'Primary' : 'Set Primary'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await productService.deleteProductImage(img);
                                  toast.success('Image removed.');
                                  await loadAll(false);
                                } catch (err) {
                                  toast.error(err.message);
                                }
                              }}
                              className="text-ed-error hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="flex items-center justify-between pt-1.5 border-t border-ed-border/70">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveImage(sortedImages, idx, -1)}
                              aria-label={`Move image ${idx + 1} earlier`}
                              className="inline-flex items-center gap-1 text-ed-secondary hover:text-ed-primary disabled:opacity-30 disabled:pointer-events-none"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              Earlier
                            </button>
                            <button
                              type="button"
                              disabled={idx === sortedImages.length - 1}
                              onClick={() => handleMoveImage(sortedImages, idx, 1)}
                              aria-label={`Move image ${idx + 1} later`}
                              className="inline-flex items-center gap-1 text-ed-secondary hover:text-ed-primary disabled:opacity-30 disabled:pointer-events-none"
                            >
                              Later
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()
            )}
          </div>
        )}
      </Modal>

      {/* Size × Colour Variant Matrix Modal */}
      <Modal
        open={Boolean(variantProduct)}
        onClose={() => setVariantProduct(null)}
        title={`Variants: ${variantProduct?.name || ''}`}
        subtitle={`Base SKU: ${variantProduct?.base_sku || ''} · Selling: ${formatINR(variantProduct?.selling_price)}`}
        maxWidth="max-w-4xl"
      >
        {variantProduct && (
          <div className="space-y-6">
            <form onSubmit={handleAddVariant} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end bg-ed-surface-raised p-4 rounded-xl border border-ed-border">
              <Select label="Size" required value={variantForm.size_id} onChange={(e) => setVariantForm((p) => ({ ...p, size_id: e.target.value }))}>
                <option value="">Select</option>
                {sizes.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} ({s.label})</option>
                ))}
              </Select>
              <Select label="Colour" required value={variantForm.colour_id} onChange={(e) => setVariantForm((p) => ({ ...p, colour_id: e.target.value }))}>
                <option value="">Select</option>
                {colours.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <Input label="SKU (Auto if blank)" placeholder="AUTO" value={variantForm.sku} onChange={(e) => setVariantForm((p) => ({ ...p, sku: e.target.value }))} />
              <Input label="Initial Stock" type="number" min="0" value={variantForm.stock_quantity} onChange={(e) => setVariantForm((p) => ({ ...p, stock_quantity: e.target.value }))} />
              <Input label="Price Override" type="number" step="0.01" min="0" placeholder="Optional" value={variantForm.price_override} onChange={(e) => setVariantForm((p) => ({ ...p, price_override: e.target.value }))} />
              <Button type="submit" variant="gold" loading={savingVariant}>Add Variant</Button>
            </form>

            <div className="overflow-x-auto border border-ed-border rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                  <tr>
                    <th className="py-2.5 px-3 text-left">SKU</th>
                    <th className="py-2.5 px-3 text-left">Size</th>
                    <th className="py-2.5 px-3 text-left">Colour</th>
                    <th className="py-2.5 px-3 text-left">Price</th>
                    <th className="py-2.5 px-3 text-left">Stock</th>
                    <th className="py-2.5 px-3 text-left">Active</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ed-border/70">
                  {(variantProduct.variants || []).length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-6 text-center text-ed-muted text-xs">
                        No Size × Colour combinations added yet.
                      </td>
                    </tr>
                  ) : (
                    variantProduct.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2.5 px-3 font-mono text-xs text-ed-primary">{v.sku}</td>
                        <td className="py-2.5 px-3 font-medium text-ed-primary">{v.size?.code}</td>
                        <td className="py-2.5 px-3 text-ed-secondary">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3.5 h-3.5 rounded-full border border-ed-border" style={{ backgroundColor: v.colour?.hex_code }} />
                            {v.colour?.name}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 tabular-nums text-ed-primary">
                          {formatINR(v.price_override ?? variantProduct.selling_price)}
                        </td>
                        <td className="py-2.5 px-3 tabular-nums font-semibold">
                          <span className={v.stock_quantity <= v.low_stock_threshold ? 'text-ed-warning' : 'text-ed-primary'}>
                            {v.stock_quantity}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await productService.updateVariant(v.id, { is_active: !v.is_active });
                                toast.success(`Variant ${v.is_active ? 'deactivated' : 'activated'}.`);
                                await loadAll(false);
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                          >
                            <Badge tone={v.is_active ? 'success' : 'neutral'}>{v.is_active ? 'Active' : 'Inactive'}</Badge>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              if (!window.confirm(`Delete variant ${v.sku}?`)) return;
                              try {
                                await productService.deleteVariant(v.id);
                                loadAll();
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-ed-error" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
