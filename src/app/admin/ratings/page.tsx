'use client';

import React, { useMemo, useState } from 'react';
import { EyeOff, Info, RotateCcw, Search, Star } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { type AdminRatingRecord } from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  SpringPillTabs,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminRatingsPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const ratingsResource = useAdminResource<AdminRatingRecord[]>('ratings', []);
  const ratings = ratingsResource.items;
  const setRatings = ratingsResource.setItems;
  const [search, setSearch] = useState('');
  const [starRange, setStarRange] = useState<'all' | '5' | '4' | 'low'>('all');
  const [modalTarget, setModalTarget] = useState<AdminRatingRecord | null>(null);

  const hasFilters = search.trim().length > 0 || starRange !== 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ratings.filter((r) => {
      if (
        q &&
        !r.targetUserName.toLowerCase().includes(q) &&
        !r.reviewerUserName.toLowerCase().includes(q) &&
        !r.comment.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (starRange === '5' && r.stars !== 5) return false;
      if (starRange === '4' && r.stars !== 4) return false;
      if (starRange === 'low' && r.stars > 3) return false;
      return true;
    });
  }, [ratings, search, starRange]);

  const handleToggleHide = async (payload: { reason: string }) => {
    if (!modalTarget) return;
    const nextHidden = !modalTarget.isHidden;
    const response = await fetch('/api/admin/ratings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: modalTarget.id, isHidden: nextHidden, reason: payload.reason, label: modalTarget.targetUserName, action: nextHidden ? 'hide' : 'restore' }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    ratingsResource.reload();
    setRatings((prev) =>
      prev.map((r) =>
        r.id === modalTarget.id ? { ...r, isHidden: nextHidden, hideReason: payload.reason } : r
      )
    );
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${modalTarget.id} → ${nextHidden ? ad.status.hidden : ad.status.active}`,
    });
  };

  if (ratingsResource.loading) return <TableSkeleton rows={4} />;
  if (ratingsResource.error) return <ErrorState onRetry={ratingsResource.reload} message={ratingsResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      {/* FR-RAT-04 Integrity Notice */}
      <div className="admin-reveal surface-card flex items-start gap-3 rounded-2xl p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
        <p className="t-muted text-xs leading-relaxed">
          <strong className="t-ink">Reytinq Bütövlüyü Qaydası:</strong> Admin ulduz dəyərini səssizcə dəyişdirə bilməz. Uyğunsuz qiymətləndirmələr yalnız səbəb göstərilərək gizlədilir və profil ortalaması yalnız görünən qiymətləndirmələrdən hesablanır.
        </p>
      </div>

      <section className="admin-reveal surface-card space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SpringPillTabs
            ariaLabel="Star filter"
            value={starRange}
            onChange={setStarRange}
            options={[
              { value: 'all', label: ad.common.all },
              { value: '5', label: '5 ★' },
              { value: '4', label: '4 ★' },
              { value: 'low', label: '1–3 ★' },
            ]}
          />
          <div className="relative w-full sm:w-72">
            <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Profil və ya rəy axtar..."
              className="admin-input w-full rounded-2xl py-2 pl-10 pr-4 text-sm"
            />
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onClearFilters={() => {
            setSearch('');
            setStarRange('all');
          }}
        />
      ) : (
        <section className="admin-reveal space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="surface-card rounded-3xl p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="t-ink text-sm font-bold">{r.targetUserName}</span>
                    <span className="t-muted text-xs">← {r.reviewerUserName}</span>
                    <span className="t-muted tabular-nums text-xs">· {r.createdAt}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-1 text-amber-500" aria-label={`${r.stars} stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < r.stars ? 'fill-amber-500 text-amber-500' : 'text-slate-400/30'}`}
                      />
                    ))}
                    <span className="t-ink tabular-nums ml-1.5 text-xs font-bold">{r.stars}.0</span>
                  </div>
                  <p className="t-muted mt-2.5 text-sm leading-relaxed">{r.comment}</p>
                  {r.hideReason && (
                    <p className="mt-2 text-xs font-medium text-rose-500">
                      Gizlətmə səbəbi: {r.hideReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                  <StatusBadge
                    tone={r.isHidden ? 'neutral' : 'emerald'}
                    label={r.isHidden ? ad.status.hidden : ad.status.active}
                  />
                  <button
                    type="button"
                    onClick={() => setModalTarget(r)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      r.isHidden
                        ? 'bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500 hover:text-white'
                        : 'bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white'
                    }`}
                  >
                    {r.isHidden ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{ad.common.restore}</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>{ad.common.hide}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      <ConfirmActionModal
        open={Boolean(modalTarget)}
        title={modalTarget?.isHidden ? 'Qiymətləndirməni Bərpa Et' : 'Qiymətləndirməni Gizlət'}
        targetName={modalTarget ? `${modalTarget.targetUserName} (${modalTarget.stars} ★ · ${modalTarget.id})` : ''}
        description="Əməliyyat səbəbi ilə birlikdə audit jurnalına yazılacaq və profil ortalaması yenidən hesablanacaq."
        confirmLabel={modalTarget?.isHidden ? ad.common.restore : ad.common.hide}
        tone={modalTarget?.isHidden ? 'emerald' : 'rose'}
        onClose={() => setModalTarget(null)}
        onConfirm={handleToggleHide}
      />
    </div>
  );
}
