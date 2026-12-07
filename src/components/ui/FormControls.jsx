import { useId } from 'react';

export function Input({ label, error, hint, className = '', id: propId, ...props }) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">
          {label}
          {props.required && <span className="text-ed-error ml-0.5">*</span>}
        </label>
      )}
      <input
        id={id}
        className={`w-full min-h-[42px] rounded-xl border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted/70 focus:border-ed-accent-light focus:outline-none ${
          error ? 'border-ed-error' : 'border-ed-border'
        }`}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-ed-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-ed-error">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, hint, className = '', id: propId, rows = 3, ...props }) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">
          {label}
          {props.required && <span className="text-ed-error ml-0.5">*</span>}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`w-full rounded-xl border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted/70 focus:border-ed-accent-light focus:outline-none ${
          error ? 'border-ed-error' : 'border-ed-border'
        }`}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-ed-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-ed-error">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', id: propId, ...props }) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium uppercase tracking-wider text-ed-secondary mb-1.5">
          {label}
          {props.required && <span className="text-ed-error ml-0.5">*</span>}
        </label>
      )}
      <select
        id={id}
        className={`w-full min-h-[42px] rounded-xl border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary focus:border-ed-accent-light focus:outline-none ${
          error ? 'border-ed-error' : 'border-ed-border'
        }`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-ed-error">{error}</p>}
    </div>
  );
}
