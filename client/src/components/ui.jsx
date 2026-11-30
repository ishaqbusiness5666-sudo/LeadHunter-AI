import { Loader2, X } from 'lucide-react';
import { useEffect } from 'react';

export const Spinner = ({ size = 18, className = '' }) => (
  <Loader2 size={size} className={`animate-spin ${className}`} />
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">{title}</h1>
      {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ label, value, icon: Icon, hint, accent = 'text-accent' }) => (
  <div className="card p-4">
    <div className="flex items-start justify-between">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      {Icon && <Icon size={16} className={accent} />}
    </div>
    <p className="mt-3 font-mono text-2xl font-semibold text-white">{value}</p>
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
  </div>
);

export const SectionCard = ({ title, description, actions, children, className = '' }) => (
  <section className={`card ${className}`}>
    {(title || actions) && (
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          {title && <h2 className="section-title">{title}</h2>}
          {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
        </div>
        {actions}
      </div>
    )}
    {children}
  </section>
);

export const Badge = ({ children, className = '' }) => (
  <span className={`badge ${className}`}>{children}</span>
);

export const ScorePill = ({ score, tone }) => (
  <span className={`badge font-mono ${tone || 'border-line bg-white/5 text-muted'}`}>
    {score == null ? '—' : Math.round(score)}
  </span>
);

export const EmptyState = ({ icon: Icon, title, message, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    {Icon && (
      <div className="mb-4 rounded-xl border border-line bg-panel p-3 text-muted">
        <Icon size={22} />
      </div>
    )}
    <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
    {message && <p className="mt-1 max-w-md text-sm text-muted">{message}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const TableSkeleton = ({ rows = 5, cols = 5 }) => (
  <div className="space-y-2 p-4">
    {Array.from({ length: rows }).map((_, r) => (
      <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((__, c) => (
          <div key={c} className="skeleton h-6" />
        ))}
      </div>
    ))}
  </div>
);

export const Pagination = ({ page, pages, onChange, total }) => (
  <div className="flex flex-col gap-2 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
    <span>
      Page <span className="font-mono text-gray-300">{page}</span> of{' '}
      <span className="font-mono text-gray-300">{pages}</span>
      {typeof total === 'number' && (
        <>
          {' '}
          · <span className="font-mono text-gray-300">{total}</span> total
        </>
      )}
    </span>
    <div className="flex gap-2">
      <button
        className="btn-secondary btn-sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <button
        className="btn-secondary btn-sm"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </div>
  </div>
);

export const Modal = ({ open, onClose, title, description, children, footer, width = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative w-full ${width} animate-fade-in rounded-xl border border-line bg-surface shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-white">{title}</h2>
            {description && <p className="mt-1 text-xs text-muted">{description}</p>}
          </div>
          <button onClick={onClose} className="text-gray-500 transition hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
};

export const Field = ({ label, hint, children }) => (
  <div>
    {label && <label className="label">{label}</label>}
    {children}
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
  </div>
);

export const Alert = ({ tone = 'info', children }) => {
  const tones = {
    info: 'border-accent2/30 bg-accent2/5 text-accent2',
    warning: 'border-warning/30 bg-warning/5 text-warning',
    danger: 'border-danger/30 bg-danger/5 text-danger',
    success: 'border-success/30 bg-success/5 text-success',
  };
  return (
    <div className={`rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${tones[tone]}`}>
      {children}
    </div>
  );
};

export default {
  Spinner,
  PageHeader,
  StatCard,
  SectionCard,
  Badge,
  ScorePill,
  EmptyState,
  TableSkeleton,
  Pagination,
  Modal,
  Field,
  Alert,
};
