'use client';

import React, { useMemo, useState } from 'react';
import { Ban, Check, Search, X } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N, maskPhoneNumber } from '@/lib/admin-i18n';
import {
  type AdminJoinRequest,
  type AdminRequestStatus,
} from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  PaginationBar,
  SpringPillTabs,
  SpringSwitch,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminRequestsPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, maskPhones, setMaskPhones, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const requestsResource = useAdminResource<AdminJoinRequest[]>('requests', []);
  const requests = requestsResource.items;
  const setRequests = requestsResource.setItems;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminRequestStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminJoinRequest | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const hasFilters = search.trim().length > 0 || statusFilter !== 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (
        q &&
        !r.matchVenue.toLowerCase().includes(q) &&
        !r.applicantName.toLowerCase().includes(q) &&
        !r.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [requests, search, statusFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const decideRequest = async (req: AdminJoinRequest, next: 'accepted' | 'rejected') => {
    if (busyId || req.status !== 'pending') return;
    setBusyId(req.id);
    try {
      const response = await fetch('/api/admin/requests', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: req.id, status: next, reason: '', label: req.matchVenue, action: next }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Sorğu dəyişdirilmədi.');
      setRequests((prev) => prev.map((item) => (item.id === req.id ? { ...item, status: next } : item)));
      pushToast({
        type: 'success',
        title: ad.common.actionSuccess,
        description: `${req.applicantName} (${req.matchVenue}) → ${ad.status[next]}`,
      });
    } catch (error) {
      pushToast({ type: 'error', title: 'Xəta', description: error instanceof Error ? error.message : 'Sorğu dəyişdirilmədi.' });
    } finally { setBusyId(null); }
  };

  const handleModerationCancel = async (payload: { reason: string }) => {
    if (!cancelTarget) return;
    const response = await fetch('/api/admin/requests', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: cancelTarget.id, status: 'rejected', reason: payload.reason, label: cancelTarget.matchVenue, action: 'moderation_reject' }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    setRequests((prev) =>
      prev.map((item) =>
        item.id === cancelTarget.id
          ? { ...item, status: 'rejected', moderationReason: payload.reason }
          : item
      )
    );
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${cancelTarget.id} moderasiya səbəbilə ləğv edildi.`,
    });
  };

  const statusTone = (st: AdminRequestStatus) => {
    if (st === 'accepted') return 'emerald' as const;
    if (st === 'pending') return 'amber' as const;
    return 'rose' as const;
  };

  if (requestsResource.loading) return <TableSkeleton rows={5} />;
  if (requestsResource.error) return <ErrorState onRetry={requestsResource.reload} message={requestsResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      <section className="admin-reveal surface-card space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SpringPillTabs
            ariaLabel="Request status filter"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: ad.common.all },
              { value: 'pending', label: ad.status.pending },
              { value: 'accepted', label: ad.status.accepted },
              { value: 'rejected', label: ad.status.rejected },
            ]}
          />
          <SpringSwitch checked={maskPhones} onChange={setMaskPhones} label={ad.common.maskPhones} />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Oyun, müraciətçi və ya sorğu ID..."
              className="admin-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              className="surface-card t-muted rounded-2xl px-4 py-2 text-xs font-semibold hover:text-emerald-500"
            >
              {ad.common.clearFilters}
            </button>
          )}
        </div>
      </section>

      {paged.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onClearFilters={() => {
            setSearch('');
            setStatusFilter('all');
          }}
        />
      ) : (
        <>
          <section className="admin-reveal surface-card overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="t-border t-muted border-b text-[11px] font-bold uppercase tracking-[0.14em]" style={{ background: 'var(--bg-surface-soft)' }}>
                    <th className="px-5 py-3.5">Oyun</th>
                    <th className="px-5 py-3.5">Müraciətçi</th>
                    <th className="px-5 py-3.5">Mövqe</th>
                    <th className="px-5 py-3.5">Telefon</th>
                    <th className="px-5 py-3.5">Tarix</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Əməliyyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-crisp)' }}>
                  {paged.map((r) => (
                    <tr key={r.id} className="t-border transition hover:bg-emerald-500/[0.04]">
                      <td className="px-5 py-4">
                        <p className="t-ink font-bold">{r.matchVenue}</p>
                        <p className="t-muted tabular-nums text-xs">
                          {r.matchId} · {r.matchDateTime}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="t-ink font-semibold">{r.applicantName}</p>
                        <p className="t-muted tabular-nums text-xs">{r.id}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600">
                          {ad.role[r.role]}
                        </span>
                      </td>
                      <td className="t-muted tabular-nums px-5 py-4 text-xs">
                        {maskPhoneNumber(r.applicantPhone, maskPhones)}
                      </td>
                      <td className="t-muted tabular-nums px-5 py-4 text-xs">{r.createdAt}</td>
                      <td className="px-5 py-4">
                        <StatusBadge tone={statusTone(r.status)} label={ad.status[r.status]} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {r.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => decideRequest(r, 'accepted')}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500 hover:text-white disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Qəbul</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => decideRequest(r, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500 hover:text-white disabled:opacity-50"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Rədd</span>
                              </button>
                            </>
                          )}
                          {r.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(r)}
                              className="surface-card t-muted rounded-full p-2 transition hover:border-rose-500/40 hover:text-rose-500"
                              title="Moderasiya ləğvi"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <PaginationBar
            total={filtered.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}

      <ConfirmActionModal
        open={Boolean(cancelTarget)}
        title="Sorğunu Moderasiya Məqsədilə Ləğv Et"
        targetName={cancelTarget ? `${cancelTarget.applicantName} · ${cancelTarget.matchVenue}` : ''}
        description="Sorğu ləğv ediləcək, oyun doluluğu ardıcıl saxlanacaq və istifadəçiyə bildiriş göndərilə bilər."
        confirmLabel="Sorğunu Ləğv Et"
        tone="rose"
        showNotifyOption
        onClose={() => setCancelTarget(null)}
        onConfirm={handleModerationCancel}
      />
    </div>
  );
}
