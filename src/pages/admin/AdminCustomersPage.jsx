import { useCallback, useEffect, useState } from 'react';
import { Eye, Users } from 'lucide-react';
import { peopleService } from '../../services/peopleService';
import { formatDate, formatINR } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function AdminCustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await peopleService.listCustomers();
      setCustomers(list || []);
      setSelected((prev) => (prev ? (list || []).find((c) => c.id === prev.id) || null : null));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return !q || c.full_name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || (c.phone || '').includes(q);
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Directory"
        description="Search registered shoppers, inspect saved addresses & order history, and manage account status."
      />

      <Card className="p-4">
        <input
          type="search"
          placeholder="Search customer name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:max-w-sm rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none"
        />
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="Registered customer profiles will appear here." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ed-canvas-soft border-b border-ed-border text-xs uppercase text-ed-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Customer</th>
                  <th className="py-3 px-4 text-left">Phone</th>
                  <th className="py-3 px-4 text-left">Orders</th>
                  <th className="py-3 px-4 text-left">Total Spend</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-ed-surface-raised/60">
                    <td className="py-3 px-4">
                      <div className="font-medium text-ed-primary">{c.full_name || 'Unnamed'}</div>
                      <div className="text-xs text-ed-muted">{c.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ed-secondary">{c.phone || '—'}</td>
                    <td className="py-3 px-4 tabular-nums text-ed-primary">{c.orderCount}</td>
                    <td className="py-3 px-4 tabular-nums font-semibold text-ed-primary">{formatINR(c.totalSpend)}</td>
                    <td className="py-3 px-4">
                      <Badge tone={c.is_active ? 'success' : 'danger'}>{c.is_active ? 'Active' : 'Suspended'}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(c)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={async () => {
                          try {
                            await peopleService.setAccountActive(c.id, !c.is_active);
                            toast.success(`Customer ${c.is_active ? 'suspended' : 'reactivated'}.`);
                            load();
                          } catch (err) {
                            toast.error(err.message);
                          }
                        }}
                      >
                        {c.is_active ? 'Suspend' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.full_name || 'Customer Profile'} subtitle={selected?.email} maxWidth="max-w-3xl">
        {selected && (
          <div className="space-y-5 text-sm">
            <div>
              <h3 className="font-serif text-base text-ed-primary mb-2">Saved Addresses</h3>
              {(selected.addresses || []).length === 0 ? (
                <p className="text-xs text-ed-muted">No saved addresses.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selected.addresses.map((a) => (
                    <div key={a.id} className="rounded-xl border border-ed-border bg-ed-surface-raised p-3 text-xs text-ed-secondary">
                      <div className="font-semibold text-ed-primary">{a.full_name} ({a.address_type})</div>
                      <div>{a.address_line1} {a.address_line2}</div>
                      <div>{a.city}, {a.state} {a.postal_code}</div>
                      <div className="text-ed-muted mt-1">{a.phone}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-serif text-base text-ed-primary mb-2">Order History</h3>
              {(selected.orders || []).length === 0 ? (
                <p className="text-xs text-ed-muted">No orders placed yet.</p>
              ) : (
                <div className="border border-ed-border rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                      <tr>
                        <th className="py-2 px-3 text-left">Order #</th>
                        <th className="py-2 px-3 text-left">Date</th>
                        <th className="py-2 px-3 text-left">Status</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ed-border/70">
                      {selected.orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 px-3 font-mono text-ed-primary">{o.order_number}</td>
                          <td className="py-2 px-3 text-ed-muted">{formatDate(o.created_at)}</td>
                          <td className="py-2 px-3"><StatusBadge status={o.order_status} /></td>
                          <td className="py-2 px-3 text-right font-semibold text-ed-primary tabular-nums">{formatINR(o.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
