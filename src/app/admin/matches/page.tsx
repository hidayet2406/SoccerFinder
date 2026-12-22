'use client';

import React, { useMemo, useState } from 'react';
import {
  Ban,
  ChevronDown,
  Edit3,
  Eye,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { BAKU_DISTRICTS } from '@/lib/seed-data';
import type { MatchFormat } from '@/lib/types';
import {
  type AdminMatch,
  type AdminMatchStatus,
  type AdminJoinRequest,
} from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  PaginationBar,
  SlideOverDrawer,
  SpringPillTabs,
  SpringSwitch,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminMatchesPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const matchesResource = useAdminResource<AdminMatch[]>('matches', []);
  const requestsResource = useAdminResource<AdminJoinRequest[]>('requests', []);
  const matches = matchesResource.items;
  const setMatches = matchesResource.setItems;
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState<'all' | MatchFormat>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminMatchStatus>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [pinnedMatchId, setPinnedMatchId] = useState<string | null>(null);
  const [detailMatch, setDetailMatch] = useState<AdminMatch | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminMatch | null>(null);
  const [editTarget, setEditTarget] = useState<AdminMatch | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const hasFilters =
    search.trim().length > 0 ||
    districtFilter !== 'all' ||
    formatFilter !== 'all' ||
    statusFilter !== 'all' ||
    urgentOnly;

  const clearFilters = () => {
    setSearch('');
    setDistrictFilter('all');
    setFormatFilter('all');
    setStatusFilter('all');
    setUrgentOnly(false);
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((m) => {
      if (
        q &&
        !m.venue.toLowerCase().includes(q) &&
        !m.organizerName.toLowerCase().includes(q) &&
        !m.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (districtFilter !== 'all' && m.district !== districtFilter) return false;
      if (formatFilter !== 'all' && m.format !== formatFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (urgentOnly && !m.urgent) return false;
      return true;
    });
  }, [matches, search, districtFilter, formatFilter, statusFilter, urgentOnly]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const statusTone = (status: AdminMatchStatus) => {
    if (status === 'open') return 'emerald' as const;
    if (status === 'full' || status === 'completed') return 'neutral' as const;
    return 'rose' as const;
  };

  const handleCancelMatch = async (payload: { reason: string; notifyUser: boolean }) => {
    if (!cancelTarget) return;
    const response = await fetch('/api/admin/matches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: cancelTarget.id, status: 'cancelled', reason: payload.reason, notifyUser: payload.notifyUser, label: cancelTarget.venue, action: 'cancel' }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    matchesResource.reload();
    setMatches((prev) =>
      prev.map((m) =>
        m.id === cancelTarget.id
          ? { ...m, status: 'cancelled', moderationReason: payload.reason }
          : m
      )
    );
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${cancelTarget.venue} (${cancelTarget.id}) → ${ad.status.cancelled}`,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (editTarget.filledPlayers < 0 || editTarget.maxPlayers <= 0 || editTarget.filledPlayers > editTarget.maxPlayers) {
      setEditError('Oyunçu sayı mənfi ola bilməz və doluluq maksimumdan çox olmamalıdır.');
      return;
    }
    setEditError(null);
    const response = await fetch('/api/admin/matches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...editTarget, id: editTarget.id, label: editTarget.venue, action: 'edit' }) });
    const data = await response.json();
    if (!response.ok) { setEditError(data.error || 'Oyun yenilənmədi.'); return; }
    matchesResource.reload();
    setMatches((prev) => prev.map((m) => (m.id === editTarget.id ? editTarget : m)));
    setEditTarget(null);
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${editTarget.venue} məlumatları yeniləndi.`,
    });
  };

  if (matchesResource.loading || requestsResource.loading) return <TableSkeleton rows={6} />;
  if (matchesResource.error || requestsResource.error) return <ErrorState onRetry={() => { matchesResource.reload(); requestsResource.reload(); }} message={matchesResource.error || requestsResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      {/* Controls & Filters */}
      <section className="admin-reveal surface-card space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SpringPillTabs
            ariaLabel="Format filter"
            value={formatFilter}
            onChange={(val) => {
              setFormatFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: ad.common.all },
              { value: '5v5', label: '5v5' },
              { value: '6v6', label: '6v6' },
              { value: '7v7', label: '7v7' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-3">
            <SpringSwitch checked={urgentOnly} onChange={setUrgentOnly} label="SOS / Təcili" />
            <SpringPillTabs
              ariaLabel="View mode"
              size="xs"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'table', label: ad.common.tableView },
                { value: 'cards', label: ad.common.cardView },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Meydança, təşkilatçı və ya oyun ID..."
              className="admin-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium md:col-span-3"
          >
            <option value="all">{ad.common.all} (Rayon)</option>
            {BAKU_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AdminMatchStatus)}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium md:col-span-3"
          >
            <option value="all">{ad.common.all} (Status)</option>
            <option value="open">{ad.status.open}</option>
            <option value="full">{ad.status.full}</option>
            <option value="cancelled">{ad.status.cancelled}</option>
            <option value="completed">{ad.status.completed}</option>
          </select>

          <div className="flex items-center justify-end md:col-span-1">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="t-muted text-xs font-semibold hover:text-emerald-500"
              >
                {ad.common.clearFilters}
              </button>
            )}
          </div>
        </div>
      </section>

      {paged.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} />
      ) : viewMode === 'cards' ? (
        /* SoccerFinder Expanding Match Cards View */
        <section className="admin-reveal grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
          {paged.map((m) => {
            const isPinned = pinnedMatchId === m.id;
            const fillPct = Math.round((m.filledPlayers / m.maxPlayers) * 100);
            return (
              <article
                key={m.id}
                className={`match-card surface-card cursor-pointer rounded-3xl p-5 sm:p-6 ${isPinned ? 'is-pinned' : ''}`}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
                }}
                onClick={() => setPinnedMatchId((prev) => (prev === m.id ? null : m.id))}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {m.urgent && (
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
                          SOS
                        </span>
                      )}
                      <span className="t-muted tabular-nums text-xs font-medium">
                        {m.id} · {m.district}
                      </span>
                    </div>
                    <h3 className="t-ink mt-1.5 text-lg font-bold">{m.venue}</h3>
                  </div>
                  <span className="t-bg-soft t-border t-ink tabular-nums rounded-xl border px-2.5 py-1 text-xs font-bold">
                    {m.format}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="t-bg-soft t-muted tabular-nums rounded-lg px-2.5 py-1 font-medium">
                    {m.matchDate} · {m.startTime}
                  </span>
                  <StatusBadge tone={statusTone(m.status)} label={ad.status[m.status]} />
                </div>

                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="t-ink tabular-nums font-bold">
                    {m.pricePerPlayer} {ad.common.perPlayer}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                    <span>{ad.common.details}</span>
                    <ChevronDown className="chevron-icon h-3.5 w-3.5 transition-transform duration-300" />
                  </span>
                </div>

                <div className="expand-panel">
                  <div className="expand-inner">
                    <div className="t-border mt-4 space-y-3 border-t pt-4 text-xs">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="t-muted tabular-nums font-medium">
                            {m.filledPlayers}/{m.maxPlayers} oyunçu
                          </span>
                          <span className="tabular-nums font-bold text-emerald-500">{fillPct}%</span>
                        </div>
                        <div className="t-bg-soft mt-1.5 h-2 w-full overflow-hidden rounded-full">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="t-muted">
                          Təşkilatçı: <strong className="t-ink">{m.organizerName}</strong>
                        </span>
                        <span className="font-bold text-amber-500">{m.organizerRating.toFixed(1)} ★</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailMatch(m);
                          }}
                          className="surface-card t-ink flex-1 rounded-full py-2 font-semibold"
                        >
                          {ad.common.details}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditTarget({ ...m });
                          }}
                          className="btn-fill btn-fill-emerald flex-1 rounded-full py-2 font-semibold"
                        >
                          {ad.common.edit}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        /* Minimalist Table View */
        <section className="admin-reveal surface-card overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="t-border t-muted border-b text-[11px] font-bold uppercase tracking-[0.14em]" style={{ background: 'var(--bg-surface-soft)' }}>
                  <th className="px-5 py-3.5">Oyun / Meydança</th>
                  <th className="px-5 py-3.5">Tarix & Saat (24s)</th>
                  <th className="px-5 py-3.5">Format</th>
                  <th className="px-5 py-3.5">Təşkilatçı</th>
                  <th className="px-5 py-3.5">Doluluq</th>
                  <th className="px-5 py-3.5">Qiymət</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Əməliyyat</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-crisp)' }}>
                {paged.map((m) => (
                  <tr key={m.id} className="t-border transition hover:bg-emerald-500/[0.04]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <p className="t-ink font-bold">{m.venue}</p>
                        {m.urgent && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                            SOS
                          </span>
                        )}
                      </div>
                      <p className="t-muted tabular-nums text-xs">
                        {m.id} · {m.district}
                      </p>
                    </td>
                    <td className="t-ink tabular-nums px-5 py-4 text-xs font-semibold">
                      {m.matchDate} · {m.startTime}
                    </td>
                    <td className="px-5 py-4">
                      <span className="t-bg-soft t-border t-ink tabular-nums rounded-xl border px-2.5 py-1 text-xs font-bold">
                        {m.format}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="t-ink text-xs font-semibold">{m.organizerName}</p>
                      <p className="text-[11px] font-bold text-amber-500">{m.organizerRating.toFixed(1)} ★</p>
                    </td>
                    <td className="px-5 py-4 tabular-nums text-xs font-bold">
                      <span className="t-ink">
                        {m.filledPlayers}/{m.maxPlayers}
                      </span>
                    </td>
                    <td className="t-ink tabular-nums px-5 py-4 text-xs font-bold">
                      {m.pricePerPlayer} {ad.common.azn}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge tone={statusTone(m.status)} label={ad.status[m.status]} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailMatch(m)}
                          className="surface-card t-ink rounded-full p-2 transition hover:border-emerald-500/40 hover:text-emerald-500"
                          aria-label={ad.common.details}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditTarget({ ...m })}
                          className="surface-card t-ink rounded-full p-2 transition hover:border-emerald-500/40 hover:text-emerald-500"
                          aria-label={ad.common.edit}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {m.status !== 'cancelled' && m.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(m)}
                            className="rounded-full bg-rose-500/10 p-2 text-rose-600 transition hover:bg-rose-500 hover:text-white"
                            aria-label={ad.common.cancel}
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
      )}

      {paged.length > 0 && (
        <PaginationBar
          total={filtered.length}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      )}

      {/* Match Detail Drawer */}
      <SlideOverDrawer
        open={Boolean(detailMatch)}
        title={detailMatch?.venue ?? ''}
        subtitle={detailMatch ? `${detailMatch.id} · ${detailMatch.district} · ${detailMatch.matchDate} ${detailMatch.startTime}` : ''}
        onClose={() => setDetailMatch(null)}
      >
        {detailMatch && (
          <div className="space-y-5">
            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <StatusBadge tone={statusTone(detailMatch.status)} label={ad.status[detailMatch.status]} />
                <span className="t-ink tabular-nums text-sm font-bold">
                  {detailMatch.pricePerPlayer} {ad.common.perPlayer}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="t-muted">Format</dt>
                  <dd className="t-ink mt-0.5 font-bold">{detailMatch.format}</dd>
                </div>
                <div>
                  <dt className="t-muted">Doluluq</dt>
                  <dd className="t-ink mt-0.5 font-bold tabular-nums">
                    {detailMatch.filledPlayers} / {detailMatch.maxPlayers}
                  </dd>
                </div>
                <div>
                  <dt className="t-muted">Təşkilatçı</dt>
                  <dd className="t-ink mt-0.5 font-bold">{detailMatch.organizerName}</dd>
                </div>
                <div>
                  <dt className="t-muted">Yaradılıb</dt>
                  <dd className="t-ink mt-0.5 font-semibold tabular-nums">{detailMatch.createdAt}</dd>
                </div>
              </dl>
              {detailMatch.moderationReason && (
                <div className="mt-3 rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
                  <strong>Moderasiya qeydi:</strong> {detailMatch.moderationReason}
                </div>
              )}
            </div>

            <div>
              <h4 className="t-ink text-sm font-bold">Əlaqəli Qoşulma Sorğuları</h4>
              <div className="mt-2.5 space-y-2">
                {requestsResource.items.filter((r) => r.matchId === detailMatch.id).length === 0 ? (
                  <p className="t-muted text-xs">{ad.common.noRecords}</p>
                ) : (
                  requestsResource.items.filter((r) => r.matchId === detailMatch.id).map((r) => (
                    <div key={r.id} className="surface-card flex items-center justify-between rounded-2xl px-4 py-3 text-xs">
                      <div>
                        <p className="t-ink font-bold">{r.applicantName}</p>
                        <p className="t-muted">{ad.role[r.role]} · {r.createdAt}</p>
                      </div>
                      <StatusBadge
                        tone={r.status === 'accepted' ? 'emerald' : r.status === 'pending' ? 'amber' : 'rose'}
                        label={ad.status[r.status]}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Edit Match Modal (FR-MAT-05 + Business Rule 2 validation) */}
      {editTarget && (
        <div className="modal-overlay fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="surface-card relative w-full max-w-lg rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="t-muted absolute right-4 top-4 rounded-full p-2"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="t-ink text-lg font-bold">Oyunu Redaktə Et · {editTarget.id}</h3>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="t-muted block text-xs font-semibold">Meydança</label>
                  <input
                    type="text"
                    value={editTarget.venue}
                    onChange={(e) => setEditTarget({ ...editTarget, venue: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Format</label>
                  <select
                    value={editTarget.format}
                    onChange={(e) => setEditTarget({ ...editTarget, format: e.target.value as MatchFormat })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="5v5">5v5</option>
                    <option value="6v6">6v6</option>
                    <option value="7v7">7v7</option>
                  </select>
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Tələb olunan səviyyə</label>
                  <select
                    value={editTarget.requiredSkillLevel ?? 'amateur'}
                    onChange={(e) => setEditTarget({ ...editTarget, requiredSkillLevel: e.target.value as AdminMatch['requiredSkillLevel'] })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="amateur">Həvəskar</option>
                    <option value="intermediate">Orta</option>
                    <option value="professional">Peşəkar</option>
                  </select>
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Tarix</label>
                  <input
                    type="date"
                    value={editTarget.matchDate}
                    onChange={(e) => setEditTarget({ ...editTarget, matchDate: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Saat (24s)</label>
                  <input
                    type="time"
                    value={editTarget.startTime}
                    onChange={(e) => setEditTarget({ ...editTarget, startTime: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Qiymət (AZN / nəfər)</label>
                  <input
                    type="number"
                    min={0}
                    value={editTarget.pricePerPlayer}
                    onChange={(e) => setEditTarget({ ...editTarget, pricePerPlayer: Number(e.target.value) })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Doluluq / Maksimum</label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      value={editTarget.filledPlayers}
                      onChange={(e) => setEditTarget({ ...editTarget, filledPlayers: Number(e.target.value) })}
                      className="admin-input w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                    />
                    <span className="t-muted">/</span>
                    <input
                      type="number"
                      value={editTarget.maxPlayers}
                      onChange={(e) => setEditTarget({ ...editTarget, maxPlayers: Number(e.target.value) })}
                      className="admin-input w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>
              {editError && <p className="text-xs font-semibold text-rose-500">{editError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="surface-card t-ink rounded-full px-5 py-2 text-xs font-semibold"
                >
                  {ad.common.cancel}
                </button>
                <button type="submit" className="btn-fill btn-fill-emerald rounded-full px-5 py-2 text-xs font-semibold">
                  {ad.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel / Hide Confirmation Modal (FR-MAT-04) */}
      <ConfirmActionModal
        open={Boolean(cancelTarget)}
        title="Oyunu Ləğv Et / Gizlət"
        targetName={cancelTarget ? `${cancelTarget.venue} · ${cancelTarget.matchDate} ${cancelTarget.startTime}` : ''}
        description="Kalıcı silmə əvəzinə oyunun statusu ləğv edilmiş kimi yenilənəcək və səbəb audit jurnalına yazılacaq."
        confirmLabel="Oyunu Ləğv Et"
        tone="rose"
        showNotifyOption
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelMatch}
      />
    </div>
  );
}
