'use client';

import React, { useState } from 'react';
import { Bell, RefreshCw, Send } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { type AdminNotificationLog } from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminNotificationsPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const logsResource = useAdminResource<AdminNotificationLog[]>('notifications', []);
  const logs = logsResource.items;
  const setLogs = logsResource.setItems;
  const [audience, setAudience] = useState('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('/#oyunlar');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const canSend = title.trim().length >= 3 && message.trim().length >= 5;

  const handleConfirmSend = async () => {
    const response = await fetch('/api/admin/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audience, title: title.trim(), message: message.trim(), link: link.trim() || '/' }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    logsResource.reload();
    setTitle('');
    setMessage('');
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${data.item.sent_count} alıcıya bildiriş göndərildi.`,
    });
  };

  const retryFailed = (_id: string) => logsResource.reload();

  if (logsResource.loading) return <TableSkeleton rows={4} />;
  if (logsResource.error) return <ErrorState onRetry={logsResource.reload} message={logsResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      <div className="admin-reveal grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Composer */}
        <section className="surface-card rounded-3xl p-6 lg:col-span-7">
          <h2 className="t-ink text-base font-bold">Sistem İçi Bildiriş Göndər</h2>
          <p className="t-muted mt-0.5 text-xs">
            Göndərmədən əvvəl önizləməni yoxlayın. Toplu göndəriş yalnız filtrli hədəf qrupuna tətbiq olunur.
          </p>

          <div className="mt-5 space-y-4 text-sm">
            <div>
              <label className="t-muted block text-xs font-semibold">Hədəf Alıcı / Segment</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="admin-input mt-1.5 w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium"
              >
                <option value="all">Bütün aktiv istifadəçilər</option>
                <option value="goalkeepers">Aktiv qapıçı elanlarının sahibləri</option>
              </select>
            </div>

            <div>
              <label className="t-muted block text-xs font-semibold">Başlıq</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Məs: Bu axşam son yerlər açıqdır"
                className="admin-input mt-1.5 w-full rounded-2xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="t-muted block text-xs font-semibold">Mətn</label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="İstifadəçiyə görünəcək qısa və aydın bildiriş mətni..."
                className="admin-input mt-1.5 w-full rounded-2xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="t-muted block text-xs font-semibold">Daxili Bağlantı (Link)</label>
              <input
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="/#oyunlar"
                className="admin-input mt-1.5 w-full rounded-2xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <button
              type="button"
              disabled={!canSend}
              onClick={() => setConfirmOpen(true)}
              className="btn-fill btn-fill-emerald inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Önizlə və Göndər</span>
            </button>
          </div>
        </section>

        {/* Live Preview Card */}
        <section className="surface-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-500">
              Canlı Önizləmə
            </span>
            <div className="t-bg-soft t-border mt-4 rounded-2xl border p-4">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                  <Bell className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="t-ink text-sm font-bold">
                    {title.trim() || 'Bildiriş başlığı burada görünəcək'}
                  </p>
                  <p className="t-muted mt-1 text-xs leading-relaxed">
                    {message.trim() || 'İstifadəçinin bildiriş panelində görünəcək əsas mətn.'}
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-emerald-500">{link || '/'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="t-border mt-6 border-t pt-4 text-xs">
            <span className="t-muted">Seçilmiş hədəf: </span>
            <strong className="t-ink">{audience}</strong>
          </div>
        </section>
      </div>

      {/* Delivery Report History (FR-NOT-03) */}
      <section className="admin-reveal surface-card overflow-hidden rounded-3xl">
        <div className="t-border border-b px-6 py-4">
          <h3 className="t-ink text-sm font-bold">Göndəriş Hesabatı</h3>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border-crisp)' }}>
          {logs.map((log) => (
            <div key={log.id} className="t-border flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="t-ink text-sm font-bold">{log.title}</span>
                  <span className="t-muted tabular-nums text-xs">· {log.createdAt}</span>
                </div>
                <p className="t-muted mt-0.5 text-xs">{log.audience}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="tabular-nums text-xs font-semibold text-emerald-600">
                  Uğurlu: {log.sentCount}
                </span>
                {log.failedCount > 0 && (
                  <span className="tabular-nums text-xs font-semibold text-rose-500">
                    Uğursuz: {log.failedCount}
                  </span>
                )}
                <StatusBadge
                  tone={log.status === 'sent' ? 'emerald' : log.status === 'partial' ? 'amber' : 'rose'}
                  label={ad.status[log.status]}
                />
                {log.failedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => retryFailed(log.id)}
                    className="surface-card t-ink inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold hover:border-emerald-500/40"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>{ad.common.retry}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <ConfirmActionModal
        open={confirmOpen}
        title="Bildiriş Göndərişini Təsdiqlə"
        targetName={audience}
        description={`"${title}" başlıqlı bildiriş seçilmiş alıcı qrupuna göndəriləcək və audit jurnalında qeydə alınacaq.`}
        confirmLabel="Göndər"
        tone="emerald"
        requireReason={false}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSend}
      />
    </div>
  );
}
