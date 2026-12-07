import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { dashboardService } from '../../services/marketingAndSettingsService';
import { formatDate, formatINR, titleCase } from '../../lib/formatters';
import { Card, EmptyState, LoadingState, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';

const IST_OFFSET_MS = 330 * 60 * 1000;

function toISTDate(dateInput) {
  const d = new Date(dateInput);
  return new Date(d.getTime() + IST_OFFSET_MS);
}

function getISTDayKey(date) {
  return date.toISOString().slice(0, 10);
}

function buildRevenueSeries(paidOrderSeries, timeframe) {
  const nowIst = toISTDate(Date.now());
  const buckets = [];

  if (timeframe === 'daily') {
    const map = new Map();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(nowIst);
      d.setUTCDate(d.getUTCDate() - i);
      const key = getISTDayKey(d);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
      const entry = { key, label, amount: 0, count: 0 };
      buckets.push(entry);
      map.set(key, entry);
    }
    for (const item of paidOrderSeries || []) {
      if (!item.created_at) continue;
      const key = getISTDayKey(toISTDate(item.created_at));
      const target = map.get(key);
      if (target) {
        target.amount += Number(item.amount || 0);
        target.count += 1;
      }
    }
  } else if (timeframe === 'weekly') {
    const startOfCurrentWeek = new Date(nowIst);
    const day = startOfCurrentWeek.getUTCDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    startOfCurrentWeek.setUTCDate(startOfCurrentWeek.getUTCDate() - diffToMonday);
    startOfCurrentWeek.setUTCHours(0, 0, 0, 0);

    for (let i = 7; i >= 0; i -= 1) {
      const ws = new Date(startOfCurrentWeek);
      ws.setUTCDate(ws.getUTCDate() - i * 7);
      const we = new Date(ws);
      we.setUTCDate(we.getUTCDate() + 7);
      const label = ws.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
      buckets.push({
        key: getISTDayKey(ws),
        startMs: ws.getTime(),
        endMs: we.getTime(),
        label,
        amount: 0,
        count: 0,
      });
    }
    for (const item of paidOrderSeries || []) {
      if (!item.created_at) continue;
      const ms = toISTDate(item.created_at).getTime();
      const target = buckets.find((b) => ms >= b.startMs && ms < b.endMs);
      if (target) {
        target.amount += Number(item.amount || 0);
        target.count += 1;
      }
    }
  } else {
    const map = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const m = new Date(Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth() - i, 1));
      const key = m.toISOString().slice(0, 7);
      const label = m.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
      const entry = { key, label, amount: 0, count: 0 };
      buckets.push(entry);
      map.set(key, entry);
    }
    for (const item of paidOrderSeries || []) {
      if (!item.created_at) continue;
      const key = toISTDate(item.created_at).toISOString().slice(0, 7);
      const target = map.get(key);
      if (target) {
        target.amount += Number(item.amount || 0);
        target.count += 1;
      }
    }
  }

  return buckets;
}

function SalesAnalyticsChart({ buckets }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 680;
  const height = 220;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxAmount = Math.max(...buckets.map((b) => b.amount), 1000);
  const ySteps = [0, 0.25, 0.5, 0.75, 1];

  const points = buckets.map((b, idx) => {
    const x =
      buckets.length <= 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (buckets.length - 1)) * innerW;
    const y = padTop + innerH - (b.amount / maxAmount) * innerH;
    return { ...b, x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible" role="img" aria-label="Sales analytics chart">
        <defs>
          <linearGradient id="srSalesArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#18181B" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#18181B" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ySteps.map((ratio) => {
          const y = padTop + innerH - ratio * innerH;
          const val = Math.round(maxAmount * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#E6E0D4"
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#71717A"
                className="tabular-nums"
              >
                {val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#srSalesArea)" />}
        {linePath && <path d={linePath} fill="none" stroke="#18181B" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />}

        {points.map((pt, idx) => {
          const showLabel = buckets.length <= 8 || idx % 2 === 0 || idx === buckets.length - 1;
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={pt.key}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={pt.x - 16}
                y={padTop}
                width={32}
                height={innerH + 16}
                fill="transparent"
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5 : 3.2}
                fill={isHovered ? '#9A6E2A' : '#18181B'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#71717A"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="mt-2 flex items-center justify-between rounded-xl bg-ed-surface-raised border border-ed-border px-3.5 py-2 text-xs">
          <span className="font-medium text-ed-primary">{hovered.label}</span>
          <span className="text-ed-muted">{hovered.count} paid order{hovered.count === 1 ? '' : 's'}</span>
          <span className="font-semibold text-ed-primary tabular-nums">{formatINR(hovered.amount)}</span>
        </div>
      )}
    </div>
  );
}

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [timeframe, setTimeframe] = useState('monthly');

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const res = await dashboardService.getDashboardOverview();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOverview(false);
  }, [loadOverview]);

  const revenueBuckets = useMemo(
    () => buildRevenueSeries(data?.paidOrderSeries || [], timeframe),
    [data?.paidOrderSeries, timeframe]
  );

  if (loading) return <LoadingState label="Loading SR Clothing live snapshot..." />;
  if (error) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-ed-error mb-3">{error}</p>
        <Button onClick={() => loadOverview(false)} variant="secondary">Retry</Button>
      </Card>
    );
  }

  const {
    stats,
    orderStatusDistribution,
    lowStockVariants,
    recentOrders,
    topCustomers = [],
    notifications,
    activityLogs,
  } = data;

  const quickActions = [
    {
      title: 'Create Discount Code',
      description: 'Percentage or flat INR coupon rules',
      to: '/admin/coupons',
      classes: 'bg-[#EEF4FF] border-[#DCE7FE] hover:border-[#B6CEFD]',
    },
    {
      title: 'Curate Catalogue',
      description: 'Manage featured & seasonal drops',
      to: '/admin/products',
      classes: 'bg-[#FDF6E7] border-[#F5E4BF] hover:border-[#E8CB8B]',
    },
    {
      title: 'Announcement Banner',
      description: 'Manage storefront hero & promo tiles',
      to: '/admin/content',
      classes: 'bg-[#EDF9F1] border-[#D3EEDF] hover:border-[#A4DFBE]',
    },
    {
      title: 'Sales & Tax Reports',
      description: 'Export GST ledger & revenue metrics',
      to: '/admin/reports',
      classes: 'bg-[#F5F0FF] border-[#E5DAFE] hover:border-[#CBB5FC]',
    },
  ];

  const metricCards = [
    {
      label: 'Total Sales',
      value: formatINR(stats.totalRevenue),
      caption: `${stats.verifiedPaidOrdersCount} paid orders recorded`,
    },
    {
      label: 'Orders',
      value: String(stats.totalOrders),
      caption: `${stats.pendingOrders} pending confirmation / fulfilment`,
    },
    {
      label: 'Average Order Value',
      value: formatINR(stats.averageOrderValue),
      caption: 'Calculated strictly from live paid orders',
    },
    {
      label: 'Customers',
      value: String(stats.totalCustomers),
      caption: `+${stats.newCustomersWeek} registered this week`,
    },
    {
      label: 'Low Stock Alerts',
      value: String(stats.outOfStockCount + stats.lowStockCount),
      caption: `${stats.activeProducts} published / ${stats.totalProducts} products`,
    },
    {
      label: 'Refunds Processed',
      value: formatINR(stats.refundsTotal),
      caption: `${stats.activeReturnRequests} active return requests`,
    },
  ];

  const orderStatusEntries = Object.entries(orderStatusDistribution || {});
  const periodRevenue = revenueBuckets.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ed-primary">
            Welcome back, SR Clothing
          </h1>
          <p className="text-sm text-ed-muted mt-0.5">
            Live operational snapshot from Supabase PostgreSQL (Asia/Kolkata).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] px-3 py-1.5 text-xs font-medium text-[#067647]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Live PostgreSQL RLS
          </span>
          <button
            type="button"
            onClick={() => loadOverview(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-ed-border bg-ed-surface hover:bg-ed-surface-raised px-3.5 py-1.5 text-xs font-medium text-ed-primary transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/admin/products?new=1"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] hover:bg-[#27272A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            New Product
          </Link>
        </div>
      </div>

      {/* 4 Pastel Quick-Action Shortcut Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {quickActions.map((action) => (
          <Link
            key={action.title}
            to={action.to}
            className={`group rounded-2xl border p-4 transition-all ${action.classes}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-semibold text-[#18181B]">{action.title}</div>
              <ArrowUpRight className="w-4 h-4 text-[#52525B] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
            </div>
            <p className="text-xs text-[#52525B] mt-1">{action.description}</p>
          </Link>
        ))}
      </div>

      {/* Main Split Grid: Left 8 Cols (KPIs + Sales Analytics), Right 4 Cols (Store & Customer Insights) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 space-y-5">
          {/* 3x2 Stat Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {metricCards.map((card) => (
              <Card key={card.label} className="p-5 flex flex-col justify-between">
                <div className="text-xs font-medium text-ed-muted">{card.label}</div>
                <div className="text-2xl sm:text-[26px] font-semibold tracking-tight text-ed-primary mt-2 tabular-nums">
                  {card.value}
                </div>
                <div className="text-xs text-ed-muted mt-1.5">{card.caption}</div>
              </Card>
            ))}
          </div>

          {/* Sales Analytics Card */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-sans text-base font-semibold text-ed-primary">Sales Analytics</h2>
                <p className="text-xs text-ed-muted mt-0.5">
                  Paid revenue in INR across {timeframe} intervals (IST) ·{' '}
                  <span className="font-medium text-ed-primary tabular-nums">{formatINR(periodRevenue)}</span>
                </p>
              </div>
              <div className="inline-flex items-center rounded-full border border-ed-border bg-ed-surface-raised p-1 self-start">
                {['daily', 'weekly', 'monthly'].map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                      timeframe === tf
                        ? 'bg-[#18181B] text-white shadow-xs'
                        : 'text-ed-secondary hover:text-ed-primary'
                    }`}
                  >
                    {titleCase(tf)}
                  </button>
                ))}
              </div>
            </div>

            <SalesAnalyticsChart buckets={revenueBuckets} />
          </Card>
        </div>

        {/* Store & Customer Insights Right Panel */}
        <div className="xl:col-span-4">
          <Card className="p-5 h-full flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-base font-semibold text-ed-primary">Store & Customer Insights</h2>
                <TrendingUp className="w-4 h-4 text-ed-muted" />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-xl bg-ed-surface-raised border border-ed-border/70 px-3.5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                      <UserPlus className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-ed-primary">New Customers</div>
                      <div className="text-[11px] text-ed-muted">Last 7 days</div>
                    </div>
                  </div>
                  <div className="text-base font-semibold text-ed-primary tabular-nums">{stats.newCustomersWeek}</div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-ed-surface-raised border border-ed-border/70 px-3.5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#FDF3DC] text-[#B45309] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-ed-primary">Repeat Buyers</div>
                      <div className="text-[11px] text-ed-muted">2+ active orders</div>
                    </div>
                  </div>
                  <div className="text-base font-semibold text-ed-primary tabular-nums">{stats.repeatBuyersCount}</div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-ed-surface-raised border border-ed-border/70 px-3.5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#E9F8EE] text-[#15803D] flex items-center justify-center shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-ed-primary">Live Catalog</div>
                      <div className="text-[11px] text-ed-muted">{stats.activeBrandsCount} active brands</div>
                    </div>
                  </div>
                  <div className="text-base font-semibold text-ed-primary tabular-nums">{stats.activeProducts}</div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-ed-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ed-muted">
                  Top Customers
                </span>
                <Link to="/admin/customers" className="text-xs font-medium text-ed-accent-light hover:underline">
                  Directory
                </Link>
              </div>

              {topCustomers.length === 0 ? (
                <p className="text-xs text-ed-muted py-3">No customer order spend recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {topCustomers.map((customer) => (
                    <div key={customer.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-ed-primary truncate">{customer.name}</div>
                        <div className="text-[11px] text-ed-muted tabular-nums">
                          {customer.ordersCount} order{customer.ordersCount === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className="font-semibold text-ed-success tabular-nums shrink-0">
                        {formatINR(customer.totalSpend)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Order Status Distribution & Inventory Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-semibold text-ed-primary flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-ed-accent-light" />
              Order Status Distribution
            </h2>
            <span className="text-xs text-ed-muted tabular-nums">{stats.totalOrders} total</span>
          </div>
          {orderStatusEntries.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No order data yet" description="Status breakdown appears once real orders are placed." />
          ) : (
            <div className="space-y-3">
              {orderStatusEntries.map(([status, count]) => {
                const pct = stats.totalOrders ? Math.round((count / stats.totalOrders) * 100) : 0;
                return (
                  <div key={status} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-ed-secondary">{titleCase(status)}</span>
                      <span className="text-ed-primary font-medium tabular-nums">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-ed-canvas-soft overflow-hidden border border-ed-border">
                      <div className="h-full bg-[#18181B] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-semibold text-ed-primary flex items-center gap-2">
              <Boxes className="w-4 h-4 text-ed-accent-light" />
              Inventory Health
            </h2>
            <span className="text-xs text-ed-muted tabular-nums">{stats.totalVariants} variants</span>
          </div>
          {stats.totalVariants === 0 ? (
            <EmptyState icon={Package} title="No SKU variants yet" description="Add products and Size × Colour variants to monitor inventory health." />
          ) : (
            <div className="space-y-3 text-xs">
              {[
                { label: 'Healthy Stock', count: stats.healthyVariantsCount, cls: 'bg-ed-success' },
                { label: 'Low Stock', count: stats.lowStockCount, cls: 'bg-ed-warning' },
                { label: 'Out of Stock', count: stats.outOfStockCount, cls: 'bg-ed-error' },
              ].map((row) => {
                const pct = stats.totalVariants ? Math.round((row.count / stats.totalVariants) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-ed-secondary">{row.label}</span>
                      <span className="text-ed-primary font-medium tabular-nums">{row.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-ed-canvas-soft overflow-hidden border border-ed-border">
                      <div className={`h-full rounded-full ${row.cls}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Orders & Low Stock Variants */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-sans text-base font-semibold text-ed-primary">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-medium text-ed-accent-light hover:underline">Manage all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No orders yet" description="Orders will appear here once customers complete checkout." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ed-border text-left text-xs uppercase text-ed-muted">
                    <th className="py-2 pr-3">Order</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ed-border/70">
                  {recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-3 font-medium tabular-nums text-ed-primary">
                        {o.order_number}
                        <div className="text-[11px] text-ed-muted">{formatDate(o.created_at)}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-ed-secondary">{o.customer?.full_name || o.customer?.email || '—'}</td>
                      <td className="py-2.5 pr-3 font-medium tabular-nums text-ed-primary">{formatINR(o.total_amount)}</td>
                      <td className="py-2.5"><StatusBadge status={o.order_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-sans text-base font-semibold text-ed-primary">Out-of-Stock & Low Stock Variants</h2>
            <Link to="/admin/inventory" className="text-xs font-medium text-ed-accent-light hover:underline">Inventory ledger</Link>
          </div>
          {lowStockVariants.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Stock healthy" description="No active variants are currently below their low-stock threshold." />
          ) : (
            <div className="space-y-2.5">
              {lowStockVariants.map((v) => {
                const isOut = Number(v.stock_quantity) === 0;
                return (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                      isOut
                        ? 'border-ed-error/30 bg-ed-error/10'
                        : 'border-ed-warning/30 bg-ed-warning/10'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-ed-primary">{v.product?.name}</div>
                      <div className="text-xs text-ed-secondary">
                        SKU: <span className="font-mono">{v.sku}</span> · {v.size?.code} / {v.colour?.name}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className={`font-bold ${isOut ? 'text-ed-error' : 'text-ed-warning'}`}>
                        {isOut ? 'Out of stock' : `${v.stock_quantity} left`}
                      </span>
                      <div className="text-[11px] text-ed-muted">Threshold: {v.low_stock_threshold}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Notifications & Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-sans text-base font-semibold text-ed-primary">Recent Notifications</h2>
            <Link to="/admin/activity" className="text-xs font-medium text-ed-accent-light hover:underline">View all</Link>
          </div>
          {notifications.length === 0 ? (
            <EmptyState icon={Boxes} title="All caught up" description="Low stock alerts, new orders, and return requests appear here." />
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div key={n.id} className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between font-semibold text-ed-primary">
                    <span>{n.title}</span>
                    <span className="text-ed-muted font-normal">{formatDate(n.created_at, true)}</span>
                  </div>
                  <p className="text-ed-secondary mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-sans text-base font-semibold text-ed-primary flex items-center gap-2">
              <Activity className="w-4 h-4 text-ed-accent-light" />
              Recent Activity Log
            </h2>
            <Link to="/admin/activity" className="text-xs font-medium text-ed-accent-light hover:underline">Full audit trail</Link>
          </div>
          {activityLogs.length === 0 ? (
            <EmptyState icon={Activity} title="No audit logs yet" description="Administrative changes will appear here chronologically." />
          ) : (
            <div className="space-y-2.5">
              {activityLogs.map((log) => (
                <div key={log.id} className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between font-semibold text-ed-primary">
                    <span>{titleCase(log.action)}</span>
                    <span className="text-ed-muted font-normal">{formatDate(log.created_at, true)}</span>
                  </div>
                  <p className="text-ed-secondary mt-0.5">
                    {titleCase(log.entity_type)} {log.entity_id ? `· ${log.entity_id.slice(0, 8)}...` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
