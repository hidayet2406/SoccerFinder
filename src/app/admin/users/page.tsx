'use client';

import React, { useMemo, useState } from 'react';
import {
  Ban,
  Eye,
  Search,
  Star,
  UserCheck,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N, maskPhoneNumber } from '@/lib/admin-i18n';
import {
  type AdminGoalkeeperListing,
  type AdminJoinRequest,
  type AdminMatch,
  type AdminRatingRecord,
  type AdminSkillLevel,
  type AdminUser,
  type AdminUserStatus,
} from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  AccordionItem,
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  PaginationBar,
  SlideOverDrawer,
  SpringSwitch,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminUsersPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, maskPhones, setMaskPhones, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const usersResource = useAdminResource<AdminUser[]>('users', []);
  const matchesResource = useAdminResource<AdminMatch[]>('matches', []);
  const requestsResource = useAdminResource<AdminJoinRequest[]>('requests', []);
  const goalkeepersResource = useAdminResource<AdminGoalkeeperListing[]>('goalkeepers', []);
  const ratingsResource = useAdminResource<AdminRatingRecord[]>('ratings', []);
  const users = usersResource.items;
  const setUsers = usersResource.setItems;
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState<'all' | AdminSkillLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminUserStatus>('all');
  const [minRating, setMinRating] = useState<string>('0');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [modalTarget, setModalTarget] = useState<AdminUser | null>(null);

  const hasFilters =
    search.trim().length > 0 || skillFilter !== 'all' || statusFilter !== 'all' || minRating !== '0';

  const clearFilters = () => {
    setSearch('');
    setSkillFilter('all');
    setStatusFilter('all');
    setMinRating('0');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (q && !u.fullName.toLowerCase().includes(q) && !u.phone.toLowerCase().includes(q) && !u.id.toLowerCase().includes(q)) {
        return false;
      }
      if (skillFilter !== 'all' && u.skillLevel !== skillFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (u.avgRating < Number(minRating)) return false;
      return true;
    });
  }, [users, search, skillFilter, statusFilter, minRating]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const handleToggleSuspend = async (payload: { reason: string }) => {
    if (!modalTarget) return;
    const nextStatus: AdminUserStatus = modalTarget.status === 'active' ? 'suspended' : 'active';
    const response = await fetch('/api/admin/users', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: modalTarget.id, status: nextStatus, reason: payload.reason, label: modalTarget.fullName, action: nextStatus }) });
    const result = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: result.error }); return; }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === modalTarget.id
          ? { ...u, status: nextStatus, suspendReason: nextStatus === 'suspended' ? payload.reason : undefined }
          : u
      )
    );
    if (selectedUser?.id === modalTarget.id) {
      setSelectedUser((prev) =>
        prev ? { ...prev, status: nextStatus, suspendReason: nextStatus === 'suspended' ? payload.reason : undefined } : null
      );
    }
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${modalTarget.fullName} → ${ad.status[nextStatus]}`,
    });
  };

  if (usersResource.loading) return <TableSkeleton rows={6} />;
  if (usersResource.error) return <ErrorState onRetry={usersResource.reload} message={usersResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <section className="admin-reveal surface-card rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={lang === 'en' ? 'Name, phone or ID...' : lang === 'ru' ? 'Имя, телефон или ID...' : 'Ad, telefon və ya ID...'}
              className="admin-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value as 'all' | AdminSkillLevel)}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium lg:col-span-2"
          >
            <option value="all">{ad.common.all} (Səviyyə)</option>
            <option value="amateur">{ad.skill.amateur}</option>
            <option value="intermediate">{ad.skill.intermediate}</option>
            <option value="pro">{ad.skill.pro}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | AdminUserStatus)}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium lg:col-span-2"
          >
            <option value="all">{ad.common.all} (Status)</option>
            <option value="active">{ad.status.active}</option>
            <option value="suspended">{ad.status.suspended}</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium lg:col-span-2"
          >
            <option value="0">{ad.common.all} (★)</option>
            <option value="4.5">4.5+ ★</option>
            <option value="4.0">4.0+ ★</option>
            <option value="3.0">3.0+ ★</option>
          </select>

          <div className="flex items-center justify-between gap-2 lg:col-span-2 lg:justify-end">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="t-muted rounded-full px-3 py-2 text-xs font-semibold transition hover:text-emerald-500"
              >
                {ad.common.clearFilters}
              </button>
            )}
          </div>
        </div>

        <div className="t-border mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5">
          <SpringSwitch
            checked={maskPhones}
            onChange={setMaskPhones}
            label={ad.common.maskPhones}
          />
          <span className="t-muted tabular-nums text-xs font-medium">
            {filtered.length} {ad.nav.users.toLowerCase()}
          </span>
        </div>
      </section>

      {/* Results: Desktop Table + Mobile Card List */}
      {paged.length === 0 ? (
        <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} />
      ) : (
        <>
          <section className="admin-reveal surface-card hidden overflow-hidden rounded-3xl md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="t-border t-muted border-b text-[11px] font-bold uppercase tracking-[0.14em]" style={{ background: 'var(--bg-surface-soft)' }}>
                    <th className="px-5 py-3.5">İstifadəçi</th>
                    <th className="px-5 py-3.5">Telefon</th>
                    <th className="px-5 py-3.5">Səviyyə</th>
                    <th className="px-5 py-3.5">Reytinq</th>
                    <th className="px-5 py-3.5">Etibarlılıq</th>
                    <th className="px-5 py-3.5">Qeydiyyat</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Əməliyyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-crisp)' }}>
                  {paged.map((u) => (
                    <tr
                      key={u.id}
                      className="t-border transition hover:bg-emerald-500/[0.04]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-xs font-extrabold text-emerald-600">
                            {u.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                          </span>
                          <div>
                            <p className="t-ink font-bold">{u.fullName}</p>
                            <p className="t-muted tabular-nums text-xs">
                              {u.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="t-muted tabular-nums px-5 py-4 text-xs font-medium">
                        {maskPhoneNumber(u.phone, maskPhones)}
                      </td>
                      <td className="px-5 py-4">
                        <span className="t-bg-soft t-border t-ink rounded-full border px-2.5 py-1 text-xs font-semibold">
                          {ad.skill[u.skillLevel]}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="tabular-nums inline-flex items-center gap-1 font-bold text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-amber-500" />
                          {u.avgRating.toFixed(1)}
                          <span className="t-muted text-xs font-normal">({u.ratingsCount})</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="t-bg-soft h-1.5 w-16 overflow-hidden rounded-full">
                            <div
                              className={`h-full rounded-full ${
                                u.reliabilityScore >= 85 ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${u.reliabilityScore}%` }}
                            />
                          </div>
                          <span className="t-ink tabular-nums text-xs font-bold">{u.reliabilityScore}%</span>
                        </div>
                      </td>
                      <td className="t-muted tabular-nums px-5 py-4 text-xs">{u.createdAt}</td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          tone={u.status === 'active' ? 'emerald' : 'rose'}
                          label={ad.status[u.status]}
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className="surface-card t-ink inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition hover:border-emerald-500/40 hover:text-emerald-500"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{ad.common.details}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalTarget(u)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                              u.status === 'active'
                                ? 'bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white'
                                : 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500 hover:text-white'
                            }`}
                          >
                            {u.status === 'active' ? ad.common.suspend : ad.common.activate}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mobile Card List (320px+ friendly) */}
          <section className="space-y-3 md:hidden">
            {paged.map((u) => (
              <div key={u.id} className="surface-card rounded-3xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="t-ink text-sm font-bold">{u.fullName}</p>
                    <p className="t-muted tabular-nums text-xs">
                      {u.id}
                    </p>
                  </div>
                  <StatusBadge
                    tone={u.status === 'active' ? 'emerald' : 'rose'}
                    label={ad.status[u.status]}
                  />
                </div>
                <div className="t-muted mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="t-bg-soft rounded-lg px-2 py-1 font-medium tabular-nums">
                    {maskPhoneNumber(u.phone, maskPhones)}
                  </span>
                  <span className="t-bg-soft rounded-lg px-2 py-1 font-semibold">{ad.skill[u.skillLevel]}</span>
                  <span className="font-bold text-amber-500 tabular-nums">{u.avgRating.toFixed(1)} ★</span>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(u)}
                    className="surface-card t-ink flex-1 rounded-full py-2 text-xs font-semibold"
                  >
                    {ad.common.details}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalTarget(u)}
                    className={`flex-1 rounded-full py-2 text-xs font-semibold ${
                      u.status === 'active'
                        ? 'bg-rose-500/15 text-rose-600'
                        : 'bg-emerald-500/15 text-emerald-600'
                    }`}
                  >
                    {u.status === 'active' ? ad.common.suspend : ad.common.activate}
                  </button>
                </div>
              </div>
            ))}
          </section>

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
        </>
      )}

      {/* User Detail Drawer (FR-USR-03 — NO reservations!) */}
      <SlideOverDrawer
        open={Boolean(selectedUser)}
        title={selectedUser?.fullName ?? ''}
        subtitle={selectedUser ? `${selectedUser.id} · ${selectedUser.district} · ${selectedUser.position}` : ''}
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser && (
          <div className="space-y-5">
            <div className="surface-card rounded-2xl p-4">
              <div className="flex items-center justify-between gap-3">
                <StatusBadge
                  tone={selectedUser.status === 'active' ? 'emerald' : 'rose'}
                  label={ad.status[selectedUser.status]}
                />
                <span className="tabular-nums text-sm font-bold text-amber-500">
                  {selectedUser.avgRating.toFixed(1)} ★ ({selectedUser.ratingsCount})
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="t-muted">Telefon</dt>
                  <dd className="t-ink mt-0.5 font-semibold tabular-nums">
                    {maskPhoneNumber(selectedUser.phone, maskPhones)}
                  </dd>
                </div>
                <div>
                  <dt className="t-muted">Səviyyə</dt>
                  <dd className="t-ink mt-0.5 font-semibold">{ad.skill[selectedUser.skillLevel]}</dd>
                </div>
                <div>
                  <dt className="t-muted">Etibarlılıq</dt>
                  <dd className="t-ink mt-0.5 font-semibold tabular-nums">{selectedUser.reliabilityScore}%</dd>
                </div>
                <div>
                  <dt className="t-muted">Qeydiyyat</dt>
                  <dd className="t-ink mt-0.5 font-semibold tabular-nums">{selectedUser.createdAt}</dd>
                </div>
              </dl>
              {selectedUser.suspendReason && (
                <div className="mt-3 rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
                  <strong>Dayandırma səbəbi:</strong> {selectedUser.suspendReason}
                </div>
              )}
            </div>

            {/* Accordion Related Entities (Matches, Requests, GK Listings, Ratings — NO reservations) */}
            <div className="space-y-2.5">
              <AccordionItem
                title={ad.nav.matches}
                subtitle={`${selectedUser.matchesOrganized} təşkil edilən oyun`}
                defaultOpen
              >
                <div className="space-y-2">
                  {matchesResource.items.filter((m) => m.organizerId === selectedUser.id).length === 0 ? (
                    <p className="t-muted text-xs">{ad.common.noRecords}</p>
                  ) : (
                    matchesResource.items.filter((m) => m.organizerId === selectedUser.id).map((m) => (
                      <div key={m.id} className="t-bg-soft flex items-center justify-between rounded-xl px-3 py-2 text-xs">
                        <div>
                          <p className="t-ink font-bold">{m.venue}</p>
                          <p className="t-muted tabular-nums">
                            {m.matchDate} · {m.startTime} · {m.format}
                          </p>
                        </div>
                        <StatusBadge
                          tone={m.status === 'open' ? 'emerald' : m.status === 'cancelled' ? 'rose' : 'neutral'}
                          label={ad.status[m.status]}
                        />
                      </div>
                    ))
                  )}
                </div>
              </AccordionItem>

              <AccordionItem
                title={ad.nav.requests}
                subtitle={`${selectedUser.requestsSent} göndərilən sorğu`}
              >
                <div className="space-y-2">
                  {requestsResource.items.filter((r) => r.applicantId === selectedUser.id).length === 0 ? (
                    <p className="t-muted text-xs">{ad.common.noRecords}</p>
                  ) : (
                    requestsResource.items.filter((r) => r.applicantId === selectedUser.id).map((r) => (
                      <div key={r.id} className="t-bg-soft flex items-center justify-between rounded-xl px-3 py-2 text-xs">
                        <div>
                          <p className="t-ink font-bold">{r.matchVenue}</p>
                          <p className="t-muted tabular-nums">{r.matchDateTime}</p>
                        </div>
                        <StatusBadge
                          tone={r.status === 'accepted' ? 'emerald' : r.status === 'pending' ? 'amber' : 'rose'}
                          label={ad.status[r.status]}
                        />
                      </div>
                    ))
                  )}
                </div>
              </AccordionItem>

              <AccordionItem
                title={ad.nav.goalkeepers}
                subtitle={`${selectedUser.gkListingsCount} qapıçı elanı`}
              >
                <div className="space-y-2">
                  {goalkeepersResource.items.filter((g) => g.userId === selectedUser.id).length === 0 ? (
                    <p className="t-muted text-xs">{ad.common.noRecords}</p>
                  ) : (
                    goalkeepersResource.items.filter((g) => g.userId === selectedUser.id).map((g) => (
                      <div key={g.id} className="t-bg-soft flex items-center justify-between rounded-xl px-3 py-2 text-xs">
                        <div>
                          <p className="t-ink font-bold">{g.district} · {g.pricePerMatch} AZN</p>
                          <p className="t-muted">{g.availableTimes}</p>
                        </div>
                        <StatusBadge
                          tone={g.status === 'active' ? 'emerald' : g.status === 'review' ? 'amber' : 'neutral'}
                          label={ad.status[g.status]}
                        />
                      </div>
                    ))
                  )}
                </div>
              </AccordionItem>

              <AccordionItem
                title={ad.nav.ratings}
                subtitle={`${selectedUser.ratingsCount} qiymətləndirmə`}
              >
                <div className="space-y-2">
                  {ratingsResource.items.filter((r) => r.targetUserId === selectedUser.id).length === 0 ? (
                    <p className="t-muted text-xs">{ad.common.noRecords}</p>
                  ) : (
                    ratingsResource.items.filter((r) => r.targetUserId === selectedUser.id).map((r) => (
                      <div key={r.id} className="t-bg-soft rounded-xl px-3 py-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="t-ink font-bold">{r.reviewerUserName}</span>
                          <span className="font-bold text-amber-500">{r.stars} ★</span>
                        </div>
                        <p className="t-muted mt-1">{r.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </AccordionItem>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setModalTarget(selectedUser)}
                className={`btn-fill inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold ${
                  selectedUser.status === 'active' ? 'btn-fill-rose' : 'btn-fill-emerald'
                }`}
              >
                {selectedUser.status === 'active' ? (
                  <>
                    <Ban className="h-4 w-4" />
                    <span>{ad.common.suspend}</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" />
                    <span>{ad.common.activate}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Suspend / Activate Confirmation Modal (FR-USR-04) */}
      <ConfirmActionModal
        open={Boolean(modalTarget)}
        title={
          modalTarget?.status === 'active'
            ? lang === 'en'
              ? 'Suspend User Account'
              : 'İstifadəçi Hesabını Dayandır'
            : lang === 'en'
              ? 'Reactivate User Account'
              : 'İstifadəçi Hesabını Aktivləşdir'
        }
        targetName={modalTarget ? `${modalTarget.fullName} (${modalTarget.id})` : ''}
        description={
          modalTarget?.status === 'active'
            ? 'Hesab müvəqqəti dayandırılacaq, əməliyyat audit jurnalına yazılacaq. Sərt silmə tətbiq edilmir.'
            : 'İstifadəçi yenidən oyunlara qoşula və elan yarada biləcək.'
        }
        confirmLabel={modalTarget?.status === 'active' ? ad.common.suspend : ad.common.activate}
        tone={modalTarget?.status === 'active' ? 'rose' : 'emerald'}
        showNotifyOption
        onClose={() => setModalTarget(null)}
        onConfirm={handleToggleSuspend}
      />
    </div>
  );
}
