import { useCallback, useEffect, useState } from 'react';
import { Boxes, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { staffOperationsService } from '../../services/staff/staffOperationsService';
import { formatDate, titleCase } from '../../lib/formatters';
import { StaffAccessDenied } from '../../components/staff/StaffProtectedRoute';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function StaffProductsPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const canView = hasPermission(['view_products', 'view_inventory']);

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setProducts(await staffOperationsService.listProductsForStaff());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have permission to view products." />;
  }

  const q = search.trim().toLowerCase();
  const filtered = products.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.base_sku.toLowerCase().includes(q) || p.department.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Catalogue (Operational View)"
        description="Inspect garment styles, SKUs, sizes, and live variant availability. Pricing and tax rules remain Admin-only."
      />

      <Card className="p-4">
        <Input
          placeholder="Search products by name, base SKU, or department (men/women/kids)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Package} title="No products available" description="Catalog garments will appear here when added by Admin." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => {
            const totalStock = (p.variants || []).reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
            return (
              <Card key={p.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg text-ed-primary">{p.name}</h3>
                    <div className="text-xs text-ed-muted">
                      SKU: <span className="font-mono">{p.base_sku}</span> • {titleCase(p.department)} • {p.category?.name || ''}
                    </div>
                  </div>
                  <Badge tone={p.status === 'active' ? 'success' : 'neutral'}>{titleCase(p.status)}</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(p.variants || []).map((v) => (
                    <Badge key={v.id} tone={v.stock_quantity <= v.low_stock_threshold ? 'warning' : 'neutral'}>
                      {v.size?.code} / {v.colour?.name}: {v.stock_quantity}
                    </Badge>
                  ))}
                </div>
                <div className="text-xs text-ed-secondary pt-1 border-t border-ed-border flex justify-between">
                  <span>{p.fabric || 'Fabric unspecified'}</span>
                  <span>Total Stock: <strong className="text-ed-primary">{totalStock}</strong></span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function StaffInventoryPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [delta, setDelta] = useState('1');
  const [movementType, setMovementType] = useState('restock');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const canView = hasPermission(['view_inventory', 'update_inventory', 'restock_inventory', 'view_inventory_movements']);
  const canAdjust = hasPermission(['update_inventory']);
  const canRestock = hasPermission(['restock_inventory']);
  const canMovements = hasPermission(['view_inventory_movements']);

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [vars, movs] = await Promise.all([
        staffOperationsService.listInventoryVariants(),
        canMovements ? staffOperationsService.listInventoryMovements(60) : Promise.resolve([]),
      ]);
      setVariants(vars || []);
      setMovements(movs || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, canMovements, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canView) {
    return <StaffAccessDenied message="You do not have permission to access inventory operations." />;
  }

  const q = search.trim().toLowerCase();
  const filtered = variants.filter((v) => {
    if (lowOnly && v.stock_quantity > v.low_stock_threshold) return false;
    return !q || v.sku.toLowerCase().includes(q) || v.product?.name?.toLowerCase().includes(q);
  });

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const numDelta = Number(delta);
    if (!Number.isInteger(numDelta) || numDelta === 0) {
      toast.error('Enter a valid non-zero whole unit change.');
      return;
    }
    if (!canAdjust && (numDelta < 0 || movementType !== 'restock')) {
      toast.error('Your permission only allows positive restocking.');
      return;
    }
    setSaving(true);
    try {
      await staffOperationsService.adjustVariantStock({
        variantId: adjustTarget.id,
        delta: numDelta,
        movementType,
        reason: reason.trim() || 'Staff inventory operation',
      });
      toast.success('Stock updated and movement recorded.');
      setAdjustTarget(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory &amp; Stock Control"
        description="Monitor live variant counts, restock incoming garments, and inspect the immutable stock ledger."
      />

      <Card className="p-4 flex flex-col sm:flex-row gap-3 items-center">
        <div className="flex-1 w-full">
          <Input placeholder="Filter by SKU or product name..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer whitespace-nowrap">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="accent-[#C99A58]" />
          Low Stock Only
        </label>
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Boxes} title="No inventory variants found" description="Variants appear here when catalog SKUs exist." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">SKU</th>
                  <th className="py-3 px-4 text-left">Product &amp; Variant</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4 text-right">Threshold</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-ed-surface-raised/50">
                    <td className="py-3 px-4 font-mono text-xs text-ed-accent-light">{v.sku}</td>
                    <td className="py-3 px-4">
                      <div className="text-ed-primary font-medium">{v.product?.name}</div>
                      <div className="text-xs text-ed-muted">{v.size?.code} • {v.colour?.name}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Badge tone={v.stock_quantity <= v.low_stock_threshold ? 'warning' : 'success'}>
                        {v.stock_quantity}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-ed-muted">{v.low_stock_threshold}</td>
                    <td className="py-3 px-4 text-right">
                      {(canAdjust || canRestock) && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setAdjustTarget(v);
                            setDelta('1');
                            setMovementType('restock');
                          }}
                        >
                          {canAdjust ? 'Adjust Stock' : 'Restock'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {canMovements && movements.length > 0 && (
        <Card className="p-5 space-y-4">
          <h2 className="font-serif text-lg text-ed-primary">Recent Stock Movements ({movements.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                <tr>
                  <th className="py-2 px-3 text-left">When</th>
                  <th className="py-2 px-3 text-left">SKU</th>
                  <th className="py-2 px-3 text-left">Type</th>
                  <th className="py-2 px-3 text-right">Change</th>
                  <th className="py-2 px-3 text-right">Stock</th>
                  <th className="py-2 px-3 text-left">Performed By</th>
                  <th className="py-2 px-3 text-left">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 px-3 text-ed-muted whitespace-nowrap">{formatDate(m.created_at, true)}</td>
                    <td className="py-2 px-3 font-mono text-ed-accent-light">{m.variant?.sku}</td>
                    <td className="py-2 px-3 text-ed-primary">{titleCase(m.movement_type)}</td>
                    <td className={`py-2 px-3 text-right font-semibold ${m.quantity_change > 0 ? 'text-ed-success' : 'text-ed-warning'}`}>
                      {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                    </td>
                    <td className="py-2 px-3 text-right text-ed-secondary">{m.previous_stock} → {m.new_stock}</td>
                    <td className="py-2 px-3 text-ed-secondary">{m.actor?.email || 'System'}</td>
                    <td className="py-2 px-3 text-ed-muted">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(adjustTarget)} onClose={() => setAdjustTarget(null)} title={`Stock Update: ${adjustTarget?.sku || ''}`}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <div className="text-xs text-ed-secondary">
            Current stock: <strong className="text-ed-primary">{adjustTarget?.stock_quantity}</strong> units
          </div>

          <Select label="Movement Type" value={movementType} onChange={(e) => setMovementType(e.target.value)}>
            <option value="restock">Restock (+)</option>
            {canAdjust && <option value="manual_adjustment">Manual Adjustment (+/-)</option>}
            {canAdjust && <option value="return_restock">Return Restock (+)</option>}
          </Select>

          <Input
            label={canAdjust ? 'Quantity Change (+/- integer)' : 'Quantity Added (+)'}
            type="number"
            min={canAdjust ? undefined : 1}
            required
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
          />

          <Textarea
            label="Audit Reason"
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for stock update (e.g. Shelf recount, Received shipment)..."
          />

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving}>Apply Stock Change</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
