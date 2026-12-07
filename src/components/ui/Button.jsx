export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'ed-gold-gradient text-ed-canvas hover:brightness-105 border border-ed-accent-light/40 font-semibold shadow-ed-soft',
    gold:
      'ed-gold-gradient text-ed-canvas hover:brightness-105 border border-ed-accent-light/40 font-semibold shadow-ed-soft',
    secondary:
      'bg-ed-surface-raised text-ed-primary hover:bg-ed-surface-hover border border-ed-border hover:border-ed-border-strong',
    danger:
      'bg-ed-error/15 text-ed-error hover:bg-ed-error/25 border border-ed-error/40',
    ghost:
      'bg-transparent text-ed-secondary hover:text-ed-primary hover:bg-ed-surface-raised border border-transparent',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[36px]',
    md: 'px-4 py-2 text-sm min-h-[42px]',
    lg: 'px-5 py-2.5 text-base min-h-[48px]',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}
