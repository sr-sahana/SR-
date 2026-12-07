import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, IndianRupee, Package, Printer, ShoppingBag, TrendingUp } from 'lucide-react';
import { reportsAdminService } from '../../services/adminExtendedService';
import { downloadCsv } from '../../lib/csvExport';
import { formatDate, formatINR, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';

export function AdminReportsPage() {
  const toast = useToast();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportsAdminService.getReportsData({ fromDate, toDate });
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const applyPresetDays = (days) => {
    if (!days) {
      setFromDate('');
      setToDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFromDate(start.toISOString().slice(0, 10));
    setToDate(end.toISOString().slice(0, 10));
  };

  const handleExportSalesCsv = () => {
    if (!data?.dailyTrend?.length) return;
    downloadCsv(
      `sr-clothing-sales-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Active Orders', 'Verified Paid Revenue (INR)', 'Gross Order Value (INR)'],
      data.dailyTrend.map((d) => [d.date, d.orders, d.verifiedRevenue.toFixed(2), d.grossValue.toFixed(2)])
    );
  };

  const handleExportProductCsv = () => {
    if (!data?.productPerformance?.length) return;
    downloadCsv(
      `sr-clothing-product-performance-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Product', 'Category', 'Units Sold', 'Gross Revenue (INR)', 'Remaining Stock'],
      data.productPerformance.map((p) => [
        p.name,
        p.category,
        p.unitsSold,
        p.revenue.toFixed(2),
        p.remainingStock ?? '—',
      ])
    );
  };

  if (loading) return <LoadingState label="Generating SR Clothing financial & product reports..." />;
  if (!data) return null;

  const { summary, statusCounts, methodTotals, dailyTrend, productPerformance, categoryPerformance } = data;
  const statusEntries = Object.entries(statusCounts || {});
  const methodEntries = Object.entries(methodTotals || {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales, Revenue & Product Reports"
        description="Date-filtered financial metrics, payment channel splits, order funnel distribution, and SKU velocity."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleExportSalesCsv} disabled={!dailyTrend.length}>
              <Download className="w-4 h-4" /> Sales CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportProductCsv} disabled={!productPerformance.length}>
              <Download className="w-4 h-4" /> Product CSV
            </Button>
            <Button variant="gold" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> Print Report
            </Button>
          </>
        }
      />

      {/* Date Range Filters */}
      <Card className="p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="rep-from" className="block text-[11px] uppercase tracking-wider text-ed-muted mb-1">From Date</label>
            <input
              id="rep-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-xl border border-ed-border bg-ed-surface-raised px-3 py-2 text-xs text-ed-primary"
            />
          </div>
          <div>
            <label htmlFor="rep-to" className="block text-[11px] uppercase tracking-wider text-ed-muted mb-1">To Date</label>
            <input
              id="rep-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-xl border border-ed-border bg-ed-surface-raised px-3 py-2 text-xs text-ed-primary"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => applyPresetDays(7)}>Last 7 Days</Button>
          <Button variant="ghost" size="sm" onClick={() => applyPresetDays(30)}>Last 30 Days</Button>
          <Button variant="secondary" size="sm" onClick={() => applyPresetDays(0)}>All Time</Button>
        </div>
      </Card>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Verified Paid Revenue"
          value={formatINR(summary.verifiedPaidRevenue)}
          sub={`${summary.verifiedPaidOrdersCount} paid order(s) · Avg ${formatINR(summary.avgOrderValue)}`}
          icon={IndianRupee}
          tone="gold"
        />
        <StatCard
          label="Total Orders"
          value={summary.totalOrders}
          sub={`COD pending: ${formatINR(summary.codPendingTotal)}`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Units Sold"
          value={summary.totalUnitsSold}
          sub={`Refunded: ${formatINR(summary.refundedTotal)}`}
          icon={Package}
          tone="success"
        />
        <StatCard
          label="Discounts & GST"
          value={formatINR(summary.totalTax)}
          sub={`Discounts: ${formatINR(summary.totalDiscounts)} · Ship: ${formatINR(summary.totalShipping)}`}
          icon={TrendingUp}
        />
      </div>

      {/* Order Status & Payment Channel Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <h2 className="font-serif text-xl text-ed-primary">Order Status Distribution</h2>
          {statusEntries.length === 0 ? (
            <EmptyState icon={BarChart3} title="No orders in selected period" />
          ) : (
            <div className="space-y-3">
              {statusEntries.map(([status, count]) => {
                const pct = summary.totalOrders > 0 ? Math.round((count / summary.totalOrders) * 100) : 0;
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <StatusBadge status={status} />
                      <span className="text-ed-secondary tabular-nums">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-ed-canvas-soft overflow-hidden border border-ed-border/60">
                      <div className="h-full bg-ed-accent rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-serif text-xl text-ed-primary">Payment Channels</h2>
          {methodEntries.length === 0 ? (
            <EmptyState icon={IndianRupee} title="No payments recorded" />
          ) : (
            <div className="space-y-3">
              {methodEntries.map(([method, info]) => (
                <div key={method} className="flex items-center justify-between p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs">
                  <div className="flex items-center gap-2">
                    <Badge tone={method === 'razorpay' ? 'success' : method === 'simulated' ? 'warning' : 'gold'}>
                      {titleCase(method)}
                    </Badge>
                    <span className="text-ed-muted">{info.count} order(s)</span>
                  </div>
                  <span className="font-semibold text-ed-primary tabular-nums">{formatINR(info.amount)}</span>
                </div>
              ))}
              {summary.simulatedTotal > 0 && (
                <p className="text-[11px] text-ed-warning">
                  Note: Simulated demo transactions ({formatINR(summary.simulatedTotal)}) are excluded from Verified Paid Revenue.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Category & Product Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h2 className="font-serif text-xl text-ed-primary">Category Performance</h2>
          {categoryPerformance.length === 0 ? (
            <p className="text-xs text-ed-muted">No category sales in selected period.</p>
          ) : (
            <div className="space-y-2.5">
              {categoryPerformance.map((cat) => (
                <div key={cat.category} className="flex items-center justify-between p-3 rounded-xl bg-ed-surface-raised border border-ed-border text-xs">
                  <div>
                    <div className="font-medium text-ed-primary">{cat.category}</div>
                    <div className="text-ed-muted">{cat.unitsSold} unit(s) sold</div>
                  </div>
                  <span className="font-semibold text-ed-accent-light tabular-nums">{formatINR(cat.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-4">
          <h2 className="font-serif text-xl text-ed-primary">Top Product Performance</h2>
          {productPerformance.length === 0 ? (
            <p className="text-xs text-ed-muted">No product sales in selected period.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Product</th>
                    <th className="py-2.5 px-3 text-left">Category</th>
                    <th className="py-2.5 px-3 text-right">Units</th>
                    <th className="py-2.5 px-3 text-right">Stock Left</th>
                    <th className="py-2.5 px-3 text-right">Gross Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ed-border/70">
                  {productPerformance.slice(0, 15).map((prod) => (
                    <tr key={prod.name} className="hover:bg-ed-surface-raised/60">
                      <td className="py-2.5 px-3 font-medium text-ed-primary">{prod.name}</td>
                      <td className="py-2.5 px-3 text-ed-muted">{prod.category}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-ed-primary">{prod.unitsSold}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-ed-secondary">{prod.remainingStock ?? '—'}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-ed-accent-light tabular-nums">
                        {formatINR(prod.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Daily Trend */}
      <Card className="p-5 space-y-4">
        <h2 className="font-serif text-xl text-ed-primary">Daily Sales Breakdown</h2>
        {dailyTrend.length === 0 ? (
          <p className="text-xs text-ed-muted">No active sales recorded in the selected date range.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-ed-canvas-soft border-b border-ed-border uppercase text-ed-muted">
                <tr>
                  <th className="py-2.5 px-3 text-left">Date</th>
                  <th className="py-2.5 px-3 text-right">Orders</th>
                  <th className="py-2.5 px-3 text-right">Verified Paid Revenue</th>
                  <th className="py-2.5 px-3 text-right">Gross Order Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ed-border/70">
                {dailyTrend.map((day) => (
                  <tr key={day.date} className="hover:bg-ed-surface-raised/60">
                    <td className="py-2.5 px-3 text-ed-primary">{formatDate(day.date)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-ed-secondary">{day.orders}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-ed-success">
                      {formatINR(day.verifiedRevenue)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-ed-primary">
                      {formatINR(day.grossValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
