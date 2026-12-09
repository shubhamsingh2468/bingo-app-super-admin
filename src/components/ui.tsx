'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="page-heading">
      <div><span className="eyebrow">GOOD BINGO / OPERATIONS</span><h1>{title}</h1><p>{subtitle}</p></div>
      {action}
    </div>
  );
}

export function Card({ title, action, children, className = '' }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <div className="card-header"><h2>{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const tone = ['ACTIVE', 'APPROVED', 'PUBLISHED', 'CONNECTED', 'PLAYING'].includes(value) ? 'green'
    : ['PENDING', 'COUNTDOWN', 'DRAFT', 'QUEUED'].includes(value) ? 'yellow'
      : ['REJECTED', 'SUSPENDED', 'FAILED', 'ENDED', 'ARCHIVED'].includes(value) ? 'red'
        : ['WAITING', 'REVIEWED'].includes(value) ? 'blue' : 'gray';
  return <span className={`badge ${tone}`}>{value.replaceAll('_', ' ')}</span>;
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

export function Feedback({ error, success, onDismiss }: { error?: string; success?: string; onDismiss?: () => void }) {
  if (!error && !success) return null;
  return (
    <div role={error ? 'alert' : 'status'} className={`${error ? 'error-banner' : 'success-banner'} mb-4`}>
      {error ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      <span className="flex-1">{error || success}</span>
      {onDismiss ? <button type="button" aria-label="Dismiss message" onClick={onDismiss}><X size={14} /></button> : null}
    </div>
  );
}

export function LoadingCards({ count = 4 }: { count?: number }) {
  return <div className="stats-grid">{Array.from({ length: count }, (_, index) => <div key={index} className="skeleton" />)}</div>;
}

export function Pager({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="pager">
      <span>Showing {total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total}</span>
      <div className="pager-actions">
        <button className="secondary-button" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="secondary-button" type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  onConfirm,
  onClose,
  busy = false,
  children,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onClose();
    }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <header className="modal-header"><h2 id="confirm-title">{title}</h2><button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog"><X size={16} /></button></header>
        <div className="modal-content">
          <p className="m-0 text-xs leading-5 text-slate-500">{description}</p>
          {children}
          <div className="modal-actions">
            <button type="button" className="secondary-button" disabled={busy} onClick={onClose}>Cancel</button>
            <button type="button" className={tone === 'danger' ? 'danger-button' : 'primary-button'} disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function useRefreshListener(refresh: () => void) {
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  useEffect(() => {
    const handler = () => refreshRef.current();
    window.addEventListener('admin:refresh', handler);
    return () => window.removeEventListener('admin:refresh', handler);
  }, []);
}

export function Currency({ value }: { value: number }) {
  return <span>{new Intl.NumberFormat(undefined, { style: 'currency', currency: 'ETB', maximumFractionDigits: 2 }).format(value)}</span>;
}
