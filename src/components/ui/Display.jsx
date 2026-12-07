import { titleCase } from '../../lib/formatters';

const TONE_CLASSES = {
  neutral: 'bg-ed-surface-raised text-ed-secondary border-ed-border',
  gold: 'bg-ed-accent/10 text-ed-accent-light border-ed-border-strong',
  success: 'bg-ed-success/15 text-ed-success border-ed-success/40',
  warning: 'bg-ed-warning/15 text-ed-warning border-ed-warning/40',
  danger: 'bg-ed-error/15 text-ed-error border-ed-error/40',
  info: 'bg-sky-500/15 text-sky-600 border-sky-500/30',
  dark: 'bg-ed-primary text-ed-canvas border-ed-border-strong',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone] || TONE_CLASSES.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

const STATUS_TONE_MAP = {
  active: 'success',
  approved: 'success',
  completed: 'success',
  delivered: 'success',
  paid: 'success',
  cod_collected: 'success',
  resolved: 'success',
  packed: 'info',
  shipped: 'info',
  dispatched: 'info',
  in_transit: 'info',
  out_for_delivery: 'info',
  awaiting_customer: 'info',
  created: 'info',
  confirmed: 'gold',
  processing: 'gold',
  under_review: 'gold',
  in_progress: 'gold',
  pending: 'warning',
  requested: 'warning',
  unpacked: 'warning',
  cod_pending: 'warning',
  open: 'warning',
  draft: 'neutral',
  archived: 'neutral',
  inactive: 'neutral',
  closed: 'neutral',
  expired: 'neutral',
  cancelled: 'danger',
  rejected: 'danger',
  failed: 'danger',
  returned: 'danger',
  refunded: 'danger',
};

export function StatusBadge({ status }) {
  const tone = STATUS_TONE_MAP[status] || 'neutral';
  return <Badge tone={tone}>{titleCase(status)}</Badge>;
}

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-ed-border bg-ed-surface text-ed-primary shadow-ed-soft ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl text-ed-primary">{title}</h1>
        {description && <p className="text-sm text-ed-muted mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading records...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-ed-muted">
      <div className="w-7 h-7 border-2 border-ed-accent border-t-transparent rounded-full animate-spin mb-3" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center border border-dashed border-ed-border rounded-2xl bg-ed-canvas-soft/60">
      {Icon && <Icon className="w-10 h-10 text-ed-accent mb-3" />}
      <h3 className="font-serif text-lg text-ed-primary">{title}</h3>
      {description && <p className="text-sm text-ed-muted mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const STAT_TONES = {
  neutral: 'text-ed-accent-light bg-ed-surface-raised border-ed-border',
  gold: 'text-ed-accent-light bg-ed-accent/15 border-ed-border-strong',
  success: 'text-ed-success bg-ed-success/15 border-ed-success/30',
  warning: 'text-ed-warning bg-ed-warning/15 border-ed-warning/30',
};

export function StatCard({ label, value, sub, icon: Icon, tone = 'neutral' }) {
  return (
    <Card className="p-5 flex items-start justify-between gap-3">
      <div>
        <div className="text-xs uppercase tracking-[0.14em] text-ed-muted">{label}</div>
        <div className="font-serif text-2xl text-ed-primary mt-1">{value}</div>
        {sub && <div className="text-xs text-ed-secondary mt-1">{sub}</div>}
      </div>
      {Icon && (
        <div className={`p-2.5 rounded-xl border ${STAT_TONES[tone] || STAT_TONES.neutral}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </Card>
  );
}
