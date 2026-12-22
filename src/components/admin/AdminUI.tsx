'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  EyeOff,
  Inbox,
  Plus,
  RefreshCw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import type { AdminToast } from './AdminContext';

export function SoccerFinderBrand({
  compact = false,
  badge,
}: {
  compact?: boolean;
  badge?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        className="h-8 w-8 shrink-0"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M24 3C14.0589 3 6 11.0589 6 21C6 31.8 18.45 42.15 22.65 45.35C23.45 45.95 24.55 45.95 25.35 45.35C29.55 42.15 42 31.8 42 21C42 11.0589 33.9411 3 24 3Z"
          fill="#16A34A"
        />
        <circle cx="24" cy="20.5" r="11" fill="#FFFFFF" />
        <circle cx="24" cy="20.5" r="9.2" fill="#16A34A" />
        <polygon points="24,16 28.2,19.1 26.6,24 21.4,24 19.8,19.1" fill="#FFFFFF" />
        <path
          d="M24 11.3V16M28.2 19.1L32.8 17.6M26.6 24L29.5 27.9M21.4 24L18.5 27.9M19.8 19.1L15.2 17.6"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <div className="flex items-center gap-2">
          <span className="t-ink text-lg tracking-tight">
            <span className="font-normal">Soccer</span>
            <span className="font-bold">Finder</span>
          </span>
          {badge && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export type StatusTone = 'emerald' | 'amber' | 'rose' | 'neutral';

export function StatusBadge({
  tone,
  label,
  icon,
}: {
  tone: StatusTone;
  label: string;
  icon?: React.ReactNode;
}) {
  const styles: Record<StatusTone, string> = {
    emerald: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/20',
    amber: 'bg-amber-500/15 text-amber-600 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-600 border-rose-500/25',
    neutral: 't-bg-soft t-muted t-border',
  };

  const defaultIcons: Record<StatusTone, React.ReactNode> = {
    emerald: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
    amber: <Clock className="h-3.5 w-3.5 shrink-0" />,
    rose: <XCircle className="h-3.5 w-3.5 shrink-0" />,
    neutral: <EyeOff className="h-3.5 w-3.5 shrink-0" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[tone]}`}
    >
      {icon ?? defaultIcons[tone]}
      <span>{label}</span>
    </span>
  );
}

export function GlowCard({
  children,
  selected = false,
  onClick,
  className = '',
}: {
  children: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <div
      onClick={onClick}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }}
      className={`match-card surface-card rounded-3xl ${selected ? 'is-pinned glow-border-active' : ''} ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SpringPillTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'sm',
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (val: T) => void;
  ariaLabel: string;
  size?: 'xs' | 'sm';
}) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = () => {
      const group = groupRef.current;
      const thumb = thumbRef.current;
      if (!group || !thumb) return;
      const active = group.querySelector(`[data-tab-value="${value}"]`) as HTMLButtonElement | null;
      if (!active) return;
      thumb.style.width = `${active.offsetWidth}px`;
      thumb.style.transform = `translateX(${active.offsetLeft - 3}px)`;
    };
    const raf = requestAnimationFrame(sync);
    window.addEventListener('resize', sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sync);
    };
  }, [value, options]);

  return (
    <div
      ref={groupRef}
      role="tablist"
      aria-label={ariaLabel}
      className="spring-pill-group max-w-full overflow-x-auto"
    >
      <div ref={thumbRef} className="spring-pill-thumb" />
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={value === opt.value}
          data-tab-value={opt.value}
          onClick={() => onChange(opt.value)}
          className={`relative z-10 whitespace-nowrap rounded-full font-semibold transition-colors ${
            size === 'xs' ? 'px-3 py-1 text-xs' : 'px-3.5 py-1.5 text-xs sm:text-sm'
          } ${value === opt.value ? 't-ink' : 't-muted'}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function SpringSwitch({
  checked,
  onChange,
  label,
  hideLabel = false,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hideLabel?: boolean;
  id?: string;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="spring-switch shrink-0"
      >
        <span className="spring-switch-knob" />
      </button>
      {!hideLabel && <span className="t-ink text-xs font-semibold sm:text-sm">{label}</span>}
    </label>
  );
}

export function AccordionItem({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`accordion-item surface-card rounded-2xl ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="t-ink text-sm font-bold sm:text-base">{title}</span>
            {badge}
          </div>
          {subtitle && <p className="t-muted mt-0.5 text-xs">{subtitle}</p>}
        </div>
        <Plus className="accordion-icon h-4 w-4 shrink-0 text-emerald-500" />
      </button>
      <div className="accordion-body">
        <div className="accordion-inner">
          <div className="t-border border-t px-5 pb-5 pt-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function ConfirmActionModal({
  open,
  title,
  targetName,
  description,
  confirmLabel,
  tone = 'rose',
  requireReason = true,
  showNotifyOption = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  targetName: string;
  description: string;
  confirmLabel: string;
  tone?: 'rose' | 'emerald';
  requireReason?: boolean;
  showNotifyOption?: boolean;
  onClose: () => void;
  onConfirm: (payload: { reason: string; notifyUser: boolean }) => void;
}) {
  const { lang } = useApp();
  const ad = ADMIN_I18N[lang];
  const [reason, setReason] = useState('');
  const [notifyUser, setNotifyUser] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success'>('idle');
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
      setSubmitState('idle');
      // SRS Section 6: Dangerous confirm button must NOT be default focused; focus cancel instead
      requestAnimationFrame(() => cancelBtnRef.current?.focus());
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState !== 'idle') return;
    if (requireReason && reason.trim().length < 4) {
      setError(ad.common.reasonRequired);
      return;
    }
    setError(null);
    setSubmitState('loading');
    setTimeout(() => {
      setSubmitState('success');
      setTimeout(() => {
        onConfirm({ reason: reason.trim(), notifyUser });
        onClose();
      }, 520);
    }, 420);
  };

  return (
    <div
      className="modal-overlay fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto p-3 [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="surface-card relative w-full max-w-md rounded-3xl p-6 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          disabled={submitState === 'loading'}
          aria-label={ad.common.close}
          className="t-muted absolute right-4 top-4 rounded-full p-2 transition hover:bg-emerald-500/10 hover:text-emerald-500"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${
              tone === 'rose'
                ? 'bg-rose-500/15 text-rose-600'
                : 'bg-emerald-500/15 text-emerald-600'
            }`}
          >
            {tone === 'rose' ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </span>
          <div>
            <h3 id="confirm-modal-title" className="t-ink text-lg font-bold">
              {title}
            </h3>
            <p className="t-muted text-xs font-medium">{targetName}</p>
          </div>
        </div>

        <p className="t-muted mt-4 text-sm leading-relaxed">{description}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {requireReason && (
            <div>
              <label className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {ad.common.reasonLabel}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={ad.common.reasonPlaceholder}
                className="admin-input mt-2 w-full rounded-2xl px-3.5 py-2.5 text-sm"
              />
              {error && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-500">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>{error}</span>
                </p>
              )}
            </div>
          )}

          {showNotifyOption && (
            <div className="t-bg-soft t-border rounded-2xl border px-3.5 py-3">
              <SpringSwitch
                checked={notifyUser}
                onChange={setNotifyUser}
                label={ad.common.notifyUser}
              />
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onClose}
              disabled={submitState === 'loading'}
              className="surface-card t-ink rounded-full px-5 py-2.5 text-xs font-semibold transition hover:border-emerald-500/40 sm:text-sm"
            >
              {ad.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitState !== 'idle'}
              className={`btn-fill inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold sm:text-sm ${
                tone === 'rose' ? 'btn-fill-rose' : 'btn-fill-emerald'
              } ${submitState !== 'idle' ? 'opacity-90' : ''}`}
            >
              {submitState === 'loading' && (
                <span className="spinner-ring h-4 w-4 rounded-full border-2 border-white/30 border-t-white" />
              )}
              {submitState === 'success' && (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path className="check-path" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SlideOverDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { lang } = useApp();
  const ad = ADMIN_I18N[lang];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay fixed inset-0 z-[75] flex justify-end"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-glass-rail t-border flex h-full w-full max-w-xl flex-col border-l shadow-2xl">
        <div className="t-border flex items-start justify-between gap-4 border-b px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <h3 className="t-ink truncate text-lg font-bold sm:text-xl">{title}</h3>
            {subtitle && <p className="t-muted mt-0.5 text-xs sm:text-sm">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ad.common.close}
            className="t-muted rounded-full p-2 transition hover:bg-emerald-500/10 hover:text-emerald-500"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 [padding-bottom:max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
          {children}
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="surface-card overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4 pb-4">
        <div className="admin-skeleton h-5 w-40 rounded-lg" />
        <div className="admin-skeleton h-8 w-28 rounded-full" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="t-border flex items-center justify-between gap-4 border-t pt-3">
            <div className="space-y-2">
              <div className="admin-skeleton h-4 w-44 rounded-md" />
              <div className="admin-skeleton h-3 w-28 rounded-md" />
            </div>
            <div className="admin-skeleton h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  hasFilters,
  onClearFilters,
}: {
  hasFilters: boolean;
  onClearFilters?: () => void;
}) {
  const { lang } = useApp();
  const ad = ADMIN_I18N[lang];

  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
        <Inbox className="h-6 w-6" />
      </span>
      <p className="t-ink mt-4 text-base font-bold">
        {hasFilters ? ad.common.noFilterMatches : ad.common.noRecords}
      </p>
      {hasFilters && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="btn-fill btn-fill-ink mt-4 rounded-full px-5 py-2 text-xs font-semibold"
        >
          {ad.common.clearFilters}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry: () => void; message?: string | null }) {
  const { lang } = useApp();
  const ad = ADMIN_I18N[lang];

  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <h3 className="t-ink mt-4 text-base font-bold">{ad.common.errorTitle}</h3>
      <p className="t-muted mt-1.5 max-w-md text-sm">{message || ad.common.errorDesc}</p>
      <button
        type="button"
        onClick={onRetry}
        className="btn-fill btn-fill-emerald mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>{ad.common.retry}</span>
      </button>
    </div>
  );
}

export function PaginationBar({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (next: number) => void;
  onPageSizeChange: (next: number) => void;
}) {
  const { lang } = useApp();
  const ad = ADMIN_I18N[lang];
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="surface-card flex flex-col items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs sm:flex-row">
      <div className="flex items-center gap-3">
        <span className="t-muted tabular-nums">
          {ad.common.showing}{' '}
          <strong className="t-ink">
            {start}–{end}
          </strong>{' '}
          {ad.common.of} <strong className="t-ink">{total}</strong>
        </span>
        <div className="flex items-center gap-1.5">
          <span className="t-muted hidden sm:inline">{ad.common.rowsPerPage}:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="admin-input rounded-xl px-2 py-1 text-xs font-semibold"
          >
            {[25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="surface-card t-ink rounded-full px-3.5 py-1.5 font-semibold transition hover:border-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {ad.common.prev}
        </button>
        <span className="t-muted tabular-nums px-1 font-semibold">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="surface-card t-ink rounded-full px-3.5 py-1.5 font-semibold transition hover:border-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {ad.common.next}
        </button>
      </div>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: AdminToast[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 [bottom:max(1rem,env(safe-area-inset-bottom))]"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="surface-card pointer-events-auto flex items-start gap-3 rounded-2xl p-4"
        >
          {t.type === 'success' ? (
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                <path className="check-path" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </span>
          ) : (
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
              <AlertCircle className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="t-ink text-xs font-bold sm:text-sm">{t.title}</p>
            {t.description && <p className="t-muted mt-0.5 text-xs">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="t-muted rounded-full p-1 transition hover:text-emerald-500"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function PitchVectorPreview({
  variant,
  name,
  turf,
}: {
  variant: 'indoor' | 'premium' | 'dome' | 'seaside' | 'outdoor';
  name: string;
  turf: string;
}) {
  const gradients: Record<typeof variant, [string, string]> = {
    indoor: ['#064E3B', '#16A34A'],
    premium: ['#047857', '#10B981'],
    dome: ['#065F46', '#059669'],
    seaside: ['#0F766E', '#10B981'],
    outdoor: ['#14532D', '#16A34A'],
  };
  const [from, to] = gradients[variant];

  return (
    <div
      className="relative h-36 w-full overflow-hidden rounded-2xl"
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      <svg
        viewBox="0 0 320 150"
        className="h-full w-full opacity-45"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="16" y="14" width="288" height="122" rx="8" stroke="#FFFFFF" strokeWidth="1.5" />
        <line x1="160" y1="14" x2="160" y2="136" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="160" cy="75" r="24" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="160" cy="75" r="3" fill="#FFFFFF" />
        <rect x="16" y="42" width="38" height="66" stroke="#FFFFFF" strokeWidth="1.5" />
        <rect x="266" y="42" width="38" height="66" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
        <span className="rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          {turf}
        </span>
        <span className="truncate pl-2 text-xs font-bold text-white/95">{name}</span>
      </div>
    </div>
  );
}

export function useScrollReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.admin-reveal'));
    if (els.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  });
}
