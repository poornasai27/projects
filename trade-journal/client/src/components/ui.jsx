import { forwardRef, useEffect } from 'react';
import { Loader2, X } from 'lucide-react';
import { cn } from '../lib/cn.js';

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110',
    secondary: 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10',
    ghost: 'text-slate-400 hover:bg-white/5 hover:text-slate-100',
    danger: 'border border-rose-500/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        Icon && <Icon className="h-4 w-4" />
      )}
      {children}
    </button>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cn('glass p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  );
}

export function Field({ id, label, error, hint, className, children }) {
  return (
    <div id={id} className={cn('space-y-1.5', className)}>
      {label && (
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </span>
      )}
      {children}
      {error ? (
        <p className="text-xs text-rose-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ error, className, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={Boolean(error)}
      className={cn('input-base', className)}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea({ error, className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={Boolean(error)}
      className={cn('input-base min-h-[96px] resize-y leading-relaxed', className)}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ error, className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={Boolean(error)}
      className={cn('input-base appearance-none pr-9', className)}
      {...props}
    >
      {children}
    </select>
  );
});

/** Pill-style single choice. Clicking the active option clears it. */
export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? '' : opt.value)}
            className={cn(
              'rounded-xl border px-3.5 py-2 text-sm font-medium transition',
              active
                ? opt.active || 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/20 hover:text-slate-200'
            )}
          >
            {opt.label ?? opt.value}
          </button>
        );
      })}
    </div>
  );
}

export function SectionCard({ step, title, hint, action, children, className }) {
  return (
    <section className={cn('glass animate-slide-up p-5 sm:p-7', className)}>
      <header className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {step !== undefined && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-xs font-bold text-slate-950">
              {step}
            </span>
          )}
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">{title}</h2>
            {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
          </div>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400/80">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-400">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="glass flex flex-col items-center justify-center px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
          <Icon className="h-6 w-6 text-slate-400" />
        </div>
      )}
      <h3 className="text-base font-semibold text-white">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="glass relative w-full max-w-md animate-slide-up p-6"
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-500 transition hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="text-sm leading-relaxed text-slate-400">{children}</div>
        {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
}
