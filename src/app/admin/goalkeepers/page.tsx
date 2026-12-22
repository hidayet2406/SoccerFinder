'use client';

import React, { useMemo, useState } from 'react';
import { Clock, EyeOff, MapPin, RotateCcw, Search, Shield, Star } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N, maskPhoneNumber } from '@/lib/admin-i18n';
import { BAKU_DISTRICTS } from '@/lib/seed-data';
import {
  type AdminGkStatus,
  type AdminGoalkeeperListing,
} from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  GlowCard,
  SpringPillTabs,
  SpringSwitch,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminGoalkeepersPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, maskPhones, setMaskPhones, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const listingsResource = useAdminResource<AdminGoalkeeperListing[]>('goalkeepers', []);
  const listings = listingsResource.items;
  const setListings = listingsResource.setItems;
  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminGkStatus>('all');
  const [modalTarget, setModalTarget] = useState<{
    item: AdminGoalkeeperListing;
    nextStatus: AdminGkStatus;
  } | null>(null);

  const hasFilters = search.trim().length > 0 || districtFilter !== 'all' || statusFilter !== 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((g) => {
      if (q && !g.displayName.toLowerCase().includes(q) && !g.id.toLowerCase().includes(q)) return false;
      if (districtFilter !== 'all' && g.district !== districtFilter) return false;
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      return true;
    });
  }, [listings, search, districtFilter, statusFilter]);

  const statusTone = (st: AdminGkStatus) => {
    if (st === 'active') return 'emerald' as const;
    if (st === 'review') return 'amber' as const;
    return 'neutral' as const;
  };

  const handleModeration = async (payload: { reason: string }) => {
    if (!modalTarget) return;
    const response = await fetch('/api/admin/goalkeepers', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: modalTarget.item.id, status: modalTarget.nextStatus, reason: payload.reason, label: modalTarget.item.displayName, action: modalTarget.nextStatus }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    listingsResource.reload();
    setListings((prev) =>
      prev.map((g) =>
        g.id === modalTarget.item.id
          ? { ...g, status: modalTarget.nextStatus, moderationReason: payload.reason }
          : g
      )
    );
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${modalTarget.item.displayName} → ${ad.status[modalTarget.nextStatus]}`,
    });
  };

  if (listingsResource.loading) return <TableSkeleton rows={4} />;
  if (listingsResource.error) return <ErrorState onRetry={listingsResource.reload} message={listingsResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      <section className="admin-reveal surface-card space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SpringPillTabs
            ariaLabel="Goalkeeper status filter"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: ad.common.all },
              { value: 'active', label: ad.status.active },
              { value: 'review', label: ad.status.review },
              { value: 'hidden', label: ad.status.hidden },
            ]}
          />
          <SpringSwitch checked={maskPhones} onChange={setMaskPhones} label={ad.common.maskPhones} />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-7">
            <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Qapıçı adı və ya elan ID..."
              className="admin-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium md:col-span-5"
          >
            <option value="all">{ad.common.all} (Rayon)</option>
            {BAKU_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onClearFilters={() => {
            setSearch('');
            setDistrictFilter('all');
            setStatusFilter('all');
          }}
        />
      ) : (
        <section className="admin-reveal grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((g) => (
            <GlowCard key={g.id} className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                    <Shield className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="t-ink text-base font-bold">{g.displayName}</h3>
                    <p className="t-muted tabular-nums text-xs">
                      {g.id} · {maskPhoneNumber(g.phone, maskPhones)}
                    </p>
                  </div>
                </div>
                <StatusBadge tone={statusTone(g.status)} label={ad.status[g.status]} />
              </div>

              <p className="t-muted mt-3 text-xs leading-relaxed">{g.experience}</p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="t-bg-soft t-ink inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium">
                  <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                  {g.district}
                </span>
                <span className="t-bg-soft t-muted inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {g.availableTimes}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 font-bold text-amber-500 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-500" />
                  {g.rating.toFixed(1)}
                </span>
              </div>

              {g.moderationReason && (
                <div className="t-bg-soft t-border mt-3 rounded-xl border px-3 py-2 text-xs">
                  <span className="t-muted font-semibold">Qeyd: </span>
                  <span className="t-ink">{g.moderationReason}</span>
                </div>
              )}

              <div className="t-border mt-4 flex items-center justify-between gap-3 border-t pt-4">
                <span className="t-ink tabular-nums text-sm font-extrabold">
                  {g.pricePerMatch} <span className="t-muted text-xs font-medium">{ad.common.perMatch}</span>
                </span>
                <div className="flex items-center gap-2">
                  {g.status !== 'hidden' ? (
                    <button
                      type="button"
                      onClick={() => setModalTarget({ item: g, nextStatus: 'hidden' })}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500 hover:text-white"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>{ad.common.hide}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalTarget({ item: g, nextStatus: 'active' })}
                      className="btn-fill btn-fill-emerald inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{ad.common.restore}</span>
                    </button>
                  )}
                  {g.status === 'review' && (
                    <button
                      type="button"
                      onClick={() => setModalTarget({ item: g, nextStatus: 'active' })}
                      className="btn-fill btn-fill-emerald rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Təsdiqlə
                    </button>
                  )}
                </div>
              </div>
            </GlowCard>
          ))}
        </section>
      )}

      <ConfirmActionModal
        open={Boolean(modalTarget)}
        title={modalTarget?.nextStatus === 'hidden' ? 'Qapıçı Elanını Gizlət' : 'Qapıçı Elanını Aktiv Et'}
        targetName={modalTarget ? `${modalTarget.item.displayName} (${modalTarget.item.id})` : ''}
        description="Elan statusu yenilənəcək və moderasiya səbəbi audit jurnalında qeydə alınacaq."
        confirmLabel={modalTarget?.nextStatus === 'hidden' ? ad.common.hide : ad.common.restore}
        tone={modalTarget?.nextStatus === 'hidden' ? 'rose' : 'emerald'}
        showNotifyOption
        onClose={() => setModalTarget(null)}
        onConfirm={handleModeration}
      />
    </div>
  );
}
