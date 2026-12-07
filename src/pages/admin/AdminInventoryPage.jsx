import { useCallback, useEffect, useState } from 'react';
import { ArrowUpDown, Download } from 'lucide-react';
import { inventoryService } from '../../services/inventoryService';
import { suppliersService } from '../../services/catalogService';
import { downloadCsv } from '../../lib/csvExport';
import { formatDate, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';

export function AdminInventoryPage() {
  const toast = useToast();
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('stock');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [adjustVariant, setAdjustVariant] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    movementType: 'restock',
    delta: 10,
    supplierId: '',
    unitCost: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [vars, movs, sups] = await Promise.all([
        inventoryService.listVariantsWithStock(),
        inventoryService.listMovements(100),
        suppliersService.list(),
      ]);
      setVariants(vars || []);
      setMovements(movs || []);
      setSuppliers(sups || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load(true);
  }, [load]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustVariant) return;
    setSubmitting(true);
    try {
      await inventoryService.adjustStock({
        variantId: adjustVariant.id,
        delta: Number(adjustForm.delta),
        movementType: adjustForm.movementType,
        reason: adjustForm.reason,
        supplierId: adjustForm.supplierId || null,
        unitCost: adjustForm.unitCost,
      });
      toast.success('Stock updated and movement logged.');
      setAdjustVariant(null);
      await load(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `sr-clothing-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
      ['SKU', 'Product', 'Department', 'Size', 'Colour', 'Stock', 'Low Stock Threshold', 'Active'],
      variants.map((v) => [
        v.sku,
        v.product?.name || '',
        v.product?.department || '',
        v.size?.code || '',
        v.colour?.name || '',
        v.stock_quantity,
        v.low_stock_threshold,
        v.is_active ? 'Yes' : 'No',
      ])
    );
  };

  const displayed = onlyLowStock
    ? variants.filter((v) => v.stock_quantity <= v.low_stock_threshold)
    : variants;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Stock Ledger"
        description="Track Size × Colour stock levels, low-stock warnings, and atomic movement history."
        actions={
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="w-4 h-4" /> Export CSV Report
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button variant={tab === 'stock' ? 'primary' : 'secondary'} size="sm" onClick={() => setTab('stock')}>
            Variant Stock ({variants.length})
          </Button>
          <Button variant={tab === 'ledger' ? 'primary' : 'secondary'} size="sm" onClick={() => setTab('ledger')}>
            Stock Movements ({movements.length})
          </Button>
        </div>
        {tab === 'stock' && (
          <label className="flex items-center gap-2 text-xs font-medium text-ed-secondary cursor-pointer">
            <input type="checkbox" className="accent-[#C99A58]" checked={onlyLowStock} onChange={(e) => setOnlyLowStock(e.target.checked)} />
            Show Low / Out of Stock Only
          </label>
        )}
      </div>

      {loading ? (
        <LoadingState />
      ) : tab === 'stock' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">SKU</th>
                  <th className="py-3 px-4 text-left">Product</th>
                  <th className="py-3 px-4 text-left">Variant</th>
                  <th className="py-3 px-4 text-left">Stock</th>
                  <th className="py-3 px-4 text-left">Alert Level</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {displayed.map((v) => {
                  const isLow = v.stock_quantity <= v.low_stock_threshold;
                  return (
                    <tr key={v.id} className="hover:bg-ed-surface-raised/60">
                      <td className="py-3 px-4 font-mono text-xs text-ed-accent-light">{v.sku}</td>
                      <td className="py-3 px-4 font-medium text-ed-primary">{v.product?.name}</td>
                      <td className="py-3 px-4 text-xs text-ed-secondary">{v.size?.code} / {v.colour?.name}</td>
                      <td className="py-3 px-4 tabular-nums font-bold">
                        <Badge tone={v.stock_quantity === 0 ? 'danger' : isLow ? 'warning' : 'success'}>
                          {v.stock_quantity} units
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums text-ed-muted">Threshold: {v.low_stock_threshold}</td>
                      <td className="py-3 px-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setAdjustVariant(v);
                            setAdjustForm({
                              movementType: 'restock',
                              delta: 10,
                              supplierId: v.product?.supplier_id || '',
                              unitCost: '',
                              reason: '',
                            });
                          }}
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" /> Adjust Stock
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Date</th>
                  <th className="py-3 px-4 text-left">SKU / Product</th>
                  <th className="py-3 px-4 text-left">Type</th>
                  <th className="py-3 px-4 text-left">Change</th>
                  <th className="py-3 px-4 text-left">Before → After</th>
                  <th className="py-3 px-4 text-left">Reason / Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {movements.map((m) => (
                  <tr key={m.id} className="text-xs hover:bg-ed-surface-raised/60">
                    <td className="py-2.5 px-4 text-ed-muted">{formatDate(m.created_at, true)}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-mono font-semibold text-ed-primary">{m.variant?.sku}</div>
                      <div className="text-ed-muted">{m.variant?.product?.name}</div>
                    </td>
                    <td className="py-2.5 px-4"><Badge tone="gold">{titleCase(m.movement_type)}</Badge></td>
                    <td className={`py-2.5 px-4 font-bold tabular-nums ${m.quantity_change >= 0 ? 'text-ed-success' : 'text-ed-error'}`}>
                      {m.quantity_change >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums text-ed-primary">{m.previous_stock} → {m.new_stock}</td>
                    <td className="py-2.5 px-4">
                      <div className="text-ed-secondary">{m.reason || '—'}</div>
                      <div className="text-ed-muted">{m.actor?.email || 'System'}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(adjustVariant)}
        onClose={() => setAdjustVariant(null)}
        title={`Adjust Stock: ${adjustVariant?.sku || ''}`}
        subtitle={`Current stock: ${adjustVariant?.stock_quantity ?? 0} units`}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <Select
            label="Movement Type"
            value={adjustForm.movementType}
            onChange={(e) => setAdjustForm((p) => ({ ...p, movementType: e.target.value }))}
          >
            <option value="restock">Supplier Restock (+)</option>
            <option value="manual_adjustment">Manual Adjustment (+/-)</option>
            <option value="return_restock">Customer Return Restock (+)</option>
          </Select>
          <Input
            label="Quantity Change (positive to add, negative to deduct)"
            type="number"
            required
            value={adjustForm.delta}
            onChange={(e) => setAdjustForm((p) => ({ ...p, delta: e.target.value }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Supplier (Optional)"
              value={adjustForm.supplierId}
              onChange={(e) => setAdjustForm((p) => ({ ...p, supplierId: e.target.value }))}
            >
              <option value="">None</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            <Input
              label="Unit Procurement Cost (INR)"
              type="number"
              step="0.01"
              min="0"
              value={adjustForm.unitCost}
              onChange={(e) => setAdjustForm((p) => ({ ...p, unitCost: e.target.value }))}
            />
          </div>
          <Input
            label="Reason / Batch Reference"
            required
            placeholder="e.g., Restock batch #2026-12"
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm((p) => ({ ...p, reason: e.target.value }))}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdjustVariant(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={submitting}>Apply Stock Update</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
