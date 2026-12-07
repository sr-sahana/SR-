import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import { calculateDiscountPercent, formatINR } from '../../lib/formatters';
import { useStoreSettings } from '../../context/StoreSettingsContext';

export function BrandMark({ compact = false }) {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ed-accent-light rounded-lg"
    >
      <div className="w-9 h-9 rounded-full bg-[#F4F0E9] p-1 flex items-center justify-center border border-ed-border-strong shrink-0">
        <img
          src="/sr-logo.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-contain"
        />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-serif text-lg sm:text-xl tracking-wide text-ed-primary group-hover:text-ed-accent-light transition-colors">
            SR CLOTHING
          </span>
          <span className="block text-[10px] uppercase tracking-[0.22em] text-ed-muted">
            Dark Editorial Luxury
          </span>
        </div>
      )}
    </Link>
  );
}

export function EditorialButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'ed-gold-gradient text-ed-canvas font-semibold shadow-ed-soft hover:brightness-105 active:brightness-95 border border-ed-accent-light/40',
    secondary:
      'bg-ed-surface-raised text-ed-primary border border-ed-border hover:bg-ed-surface-hover hover:border-ed-border-strong',
    ghost:
      'bg-transparent text-ed-secondary hover:text-ed-primary hover:bg-ed-surface-raised border border-transparent',
    outlineGold:
      'bg-transparent text-ed-accent-light border border-ed-border-strong hover:bg-ed-accent/10',
  };

  const sizes = {
    sm: 'min-h-[38px] px-3.5 py-1.5 text-xs rounded-xl',
    md: 'min-h-[48px] px-5 py-2.5 text-sm rounded-xl',
    lg: 'min-h-[52px] px-7 py-3 text-sm tracking-wide rounded-xl',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-sans transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
        />
      )}
      {children}
    </button>
  );
}

export function PriceDisplay({ sellingPrice, mrpPrice, size = 'md' }) {
  const discount = calculateDiscountPercent(mrpPrice, sellingPrice);
  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-2xl',
  };

  return (
    <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
      <span className={`font-sans font-semibold text-ed-primary ${textSizes[size]}`}>
        {formatINR(sellingPrice)}
      </span>
      {discount > 0 && mrpPrice && (
        <>
          <span className="text-xs sm:text-sm text-ed-muted line-through">
            {formatINR(mrpPrice)}
          </span>
          <span className="text-xs font-medium text-ed-accent-light">
            Save {discount}%
          </span>
        </>
      )}
    </div>
  );
}

export function ServiceAssurance({ compact = false }) {
  const { shippingMethods, businessSettings } = useStoreSettings();
  const returnPolicy = businessSettings?.return_policy || {};

  const primaryShipping = shippingMethods?.[0];
  const shippingCopy = primaryShipping
    ? primaryShipping.free_above_amount
      ? `Free shipping above ${formatINR(primaryShipping.free_above_amount)}`
      : primaryShipping.charge === 0
      ? `${primaryShipping.name} available (${primaryShipping.estimated_days_min ?? 3}–${primaryShipping.estimated_days_max ?? 7} days)`
      : `${primaryShipping.name} from ${formatINR(primaryShipping.charge)}`
    : 'Configurable India-wide delivery';

  const returnsCopy = returnPolicy.returns_enabled
    ? `${returnPolicy.return_window_days}-day return & exchange policy`
    : 'See store return & exchange policy';

  const items = [
    {
      icon: Truck,
      title: 'Delivery & Dispatch',
      desc: shippingCopy,
      to: '/policies/shipping',
    },
    {
      icon: RotateCcw,
      title: 'Returns & Exchanges',
      desc: returnsCopy,
      to: '/policies/returns',
    },
    {
      icon: ShieldCheck,
      title: 'Transparent Checkout',
      desc: 'COD & test-mode online payments',
      to: '/policies/terms',
    },
  ];

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${
        compact ? 'pt-4 border-t border-ed-border/70' : 'p-4 sm:p-5 rounded-2xl bg-ed-surface border border-ed-border'
      }`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.title}
            to={item.to}
            className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-ed-surface-raised transition-colors group"
          >
            <div className="w-9 h-9 rounded-lg bg-ed-surface-raised border border-ed-border flex items-center justify-center shrink-0 text-ed-accent group-hover:border-ed-border-strong">
              <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-ed-primary">{item.title}</p>
              <p className="text-xs text-ed-muted mt-0.5 leading-snug">{item.desc}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
