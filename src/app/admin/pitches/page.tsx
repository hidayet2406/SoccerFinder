'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, MapPin, Plus, Search, Star, X } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { BAKU_DISTRICTS } from '@/lib/seed-data';
import { type AdminPitch } from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  ConfirmActionModal,
  EmptyState,
  ErrorState,
  PaginationBar,
  PitchVectorPreview,
  SpringSwitch,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminPitchesPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];

  const pitchesResource = useAdminResource<AdminPitch[]>('pitches', []);
  const pitches = pitchesResource.items;
  const setPitches = pitchesResource.setItems;
  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'passive'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Hover Image Reveal (Floating Cursor Pitch Preview)
  const [hoveredPitch, setHoveredPitch] = useState<AdminPitch | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: -999, y: -999 });

  // Modals
  const [toggleTarget, setToggleTarget] = useState<AdminPitch | null>(null);
  const [formTarget, setFormTarget] = useState<AdminPitch | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const hasFilters = search.trim().length > 0 || districtFilter !== 'all' || activeFilter !== 'all';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pitches.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.address.toLowerCase().includes(q)) return false;
      if (districtFilter !== 'all' && p.district !== districtFilter) return false;
      if (activeFilter === 'active' && !p.isActive) return false;
      if (activeFilter === 'passive' && p.isActive) return false;
      return true;
    });
  }, [pitches, search, districtFilter, activeFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreateModal = () => {
    setIsCreating(true);
    setFormTarget({
      id: `PIT-${Math.floor(310 + Math.random() * 80)}`,
      name: '',
      district: 'Nərimanov',
      address: '',
      turf: '4G FIFA Pro',
      lighting: 'LED 1200 Lux',
      pricePerHour: 90,
      openHour: '09:00',
      closeHour: '24:00',
      rating: 4.8,
      isActive: true,
      amenities: ['Duş', 'Parking'],
      imageUrl: '',
      previewVariant: 'indoor',
    });
  };

  const handleSavePitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTarget || !formTarget.name.trim()) return;
    const response = await fetch('/api/admin/pitches', { method: isCreating ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...formTarget, id: formTarget.id, reason: formTarget.statusReason ?? '', label: formTarget.name, action: isCreating ? 'create' : 'update' }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    pitchesResource.reload();
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${formTarget.name} (${formTarget.pricePerHour} ${ad.common.perHour})`,
    });
    setFormTarget(null);
    setIsCreating(false);
  };

  const handleConfirmToggle = async (payload: { reason: string }) => {
    if (!toggleTarget) return;
    const nextActive = !toggleTarget.isActive;
    const response = await fetch('/api/admin/pitches', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...toggleTarget, id: toggleTarget.id, isActive: nextActive, reason: payload.reason, label: toggleTarget.name, action: nextActive ? 'activate' : 'deactivate' }) });
    const data = await response.json();
    if (!response.ok) { pushToast({ type: 'error', title: 'Xəta', description: data.error }); return; }
    pitchesResource.reload();
    pushToast({
      type: 'success',
      title: ad.common.actionSuccess,
      description: `${toggleTarget.name} → ${nextActive ? ad.status.active : ad.status.passive}`,
    });
  };

  if (pitchesResource.loading) return <TableSkeleton rows={5} />;
  if (pitchesResource.error) return <ErrorState onRetry={pitchesResource.reload} message={pitchesResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      {/* Filter & Create Header */}
      <section className="admin-reveal surface-card rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Meydança adı və ya ünvan..."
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
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value as 'all' | 'active' | 'passive')}
            className="admin-input rounded-2xl px-3.5 py-2.5 text-sm font-medium md:col-span-2"
          >
            <option value="all">{ad.common.all} (Status)</option>
            <option value="active">{ad.status.active}</option>
            <option value="passive">{ad.status.passive}</option>
          </select>

          <div className="flex items-center justify-end gap-2 md:col-span-3">
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-fill btn-fill-emerald inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Yeni Meydança</span>
            </button>
          </div>
        </div>
      </section>

      {paged.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onClearFilters={() => {
            setSearch('');
            setDistrictFilter('all');
            setActiveFilter('all');
          }}
        />
      ) : (
        <>
          <section className="admin-reveal surface-card overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="t-border t-muted border-b text-[11px] font-bold uppercase tracking-[0.14em]" style={{ background: 'var(--bg-surface-soft)' }}>
                    <th className="px-5 py-3.5">Meydança</th>
                    <th className="px-5 py-3.5">Ünvan & Rayon</th>
                    <th className="px-5 py-3.5">Saatlıq Qiymət</th>
                    <th className="px-5 py-3.5">İş Saatları</th>
                    <th className="px-5 py-3.5">Reytinq</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Əməliyyat</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-crisp)' }}>
                  {paged.map((p) => (
                    <tr
                      key={p.id}
                      className="t-border transition hover:bg-emerald-500/[0.05]"
                      onMouseEnter={() => {
                        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                          setHoveredPitch(p);
                        }
                      }}
                      onMouseMove={(e) => {
                        if (!hoveredPitch) return;
                        setHoverPos({
                          x: Math.min(window.innerWidth - 330, e.clientX + 20),
                          y: Math.min(window.innerHeight - 250, e.clientY - 36),
                        });
                      }}
                      onMouseLeave={() => setHoveredPitch(null)}
                    >
                      <td className="px-5 py-4">
                        <p className="t-ink font-bold">{p.name}</p>
                        <p className="t-muted text-xs">
                          {p.turf} · {p.lighting}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="t-ink text-xs font-semibold">{p.district}</p>
                        <p className="t-muted text-xs">{p.address}</p>
                      </td>
                      <td className="tabular-nums px-5 py-4 text-sm font-bold text-emerald-500">
                        {p.pricePerHour} {ad.common.azn}
                      </td>
                      <td className="t-muted tabular-nums px-5 py-4 text-xs font-medium">
                        {p.openHour} – {p.closeHour}
                      </td>
                      <td className="px-5 py-4">
                        <span className="tabular-nums inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-amber-500" />
                          {p.rating.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          tone={p.isActive ? 'emerald' : 'neutral'}
                          label={p.isActive ? ad.status.active : ad.status.passive}
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2.5">
                          <SpringSwitch
                            checked={p.isActive}
                            onChange={() => setToggleTarget(p)}
                            label={`${p.name} status`}
                            hideLabel
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreating(false);
                              setFormTarget({ ...p });
                            }}
                            className="surface-card t-ink rounded-full p-2 transition hover:border-emerald-500/40 hover:text-emerald-500"
                            aria-label={ad.common.edit}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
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

      {/* Hover Image Reveal Floating Pitch Preview Card */}
      <div
        id="pitchHoverCard"
        className={`surface-card rounded-3xl p-3 ${hoveredPitch ? 'is-visible' : ''}`}
        style={{
          transform: hoveredPitch
            ? `translate3d(${hoverPos.x}px, ${hoverPos.y}px, 0) scale(1)`
            : 'translate3d(-999px, -999px, 0) scale(0.95)',
        }}
      >
        {hoveredPitch && (
          <>
            <PitchVectorPreview
              variant={hoveredPitch.previewVariant}
              name={hoveredPitch.name}
              turf={hoveredPitch.turf}
            />
            <div className="mt-3 px-1">
              <div className="flex items-center justify-between">
                <span className="t-muted inline-flex items-center gap-1 text-xs">
                  <MapPin className="h-3 w-3 text-emerald-500" />
                  {hoveredPitch.district}
                </span>
                <span className="tabular-nums text-xs font-bold text-emerald-500">
                  {hoveredPitch.pricePerHour} {ad.common.perHour}
                </span>
              </div>
              <p className="t-muted mt-1 truncate text-[11px]">{hoveredPitch.address}</p>
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Pitch Modal (FR-PIT-02) */}
      {formTarget && (
        <div className="modal-overlay fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto p-4" role="dialog" aria-modal="true">
          <div className="surface-card relative w-full max-w-lg rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setFormTarget(null)}
              className="t-muted absolute right-4 top-4 rounded-full p-2"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="t-ink text-lg font-bold">
              {isCreating ? 'Yeni Meydança Əlavə Et' : `Meydançanı Redaktə Et · ${formTarget.id}`}
            </h3>
            <form onSubmit={handleSavePitch} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="t-muted block text-xs font-semibold">Meydança adı</label>
                  <input
                    required
                    type="text"
                    value={formTarget.name}
                    onChange={(e) => setFormTarget({ ...formTarget, name: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Rayon</label>
                  <select
                    value={formTarget.district}
                    onChange={(e) => setFormTarget({ ...formTarget, district: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  >
                    {BAKU_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="t-muted block text-xs font-semibold">Ünvan</label>
                  <input
                    required
                    type="text"
                    value={formTarget.address}
                    onChange={(e) => setFormTarget({ ...formTarget, address: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Örtük (Zəmin)</label>
                  <input
                    type="text"
                    value={formTarget.turf}
                    onChange={(e) => setFormTarget({ ...formTarget, turf: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">İşıqlandırma</label>
                  <input
                    type="text"
                    value={formTarget.lighting}
                    onChange={(e) => setFormTarget({ ...formTarget, lighting: e.target.value })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="t-muted block text-xs font-semibold">Saatlıq qiymət (AZN)</label>
                  <input
                    type="number"
                    min={0}
                    value={formTarget.pricePerHour}
                    onChange={(e) => setFormTarget({ ...formTarget, pricePerHour: Number(e.target.value) })}
                    className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="t-muted block text-xs font-semibold">Açılış</label>
                    <input
                      type="text"
                      value={formTarget.openHour}
                      onChange={(e) => setFormTarget({ ...formTarget, openHour: e.target.value })}
                      className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="t-muted block text-xs font-semibold">Bağlanış</label>
                    <input
                      type="text"
                      value={formTarget.closeHour}
                      onChange={(e) => setFormTarget({ ...formTarget, closeHour: e.target.value })}
                      className="admin-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setFormTarget(null)}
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

      {/* Active/Passive Audit Reason Modal (FR-PIT-04) */}
      <ConfirmActionModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? 'Meydançanı Passiv Et' : 'Meydançanı Aktiv Et'}
        targetName={toggleTarget ? `${toggleTarget.name} (${toggleTarget.id})` : ''}
        description="Meydançanın status dəyişikliyi və səbəbi audit jurnalına yazılacaq."
        confirmLabel={toggleTarget?.isActive ? 'Passiv Et' : 'Aktiv Et'}
        tone={toggleTarget?.isActive ? 'rose' : 'emerald'}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
      />
    </div>
  );
}
