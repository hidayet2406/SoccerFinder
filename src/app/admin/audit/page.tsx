'use client';

import React, { useMemo, useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { type AdminAuditEntry } from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  AccordionItem,
  EmptyState,
  ErrorState,
  SpringPillTabs,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

type ModuleFilter = 'all' | AdminAuditEntry['module'];

export default function AdminAuditPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState } = useAdmin();
  const ad = ADMIN_I18N[lang];
  const auditResource = useAdminResource<AdminAuditEntry[]>('audit', []);

  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>('all');
  const [search, setSearch] = useState('');

  const hasFilters = moduleFilter !== 'all' || search.trim().length > 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditResource.items.filter((entry) => {
      if (moduleFilter !== 'all' && entry.module !== moduleFilter) return false;
      if (
        q &&
        !entry.resourceLabel.toLowerCase().includes(q) &&
        !entry.action.toLowerCase().includes(q) &&
        !entry.reason.toLowerCase().includes(q) &&
        !entry.actor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [moduleFilter, search, auditResource.items]);

  if (auditResource.loading) return <TableSkeleton rows={5} />;
  if (auditResource.error) return <ErrorState onRetry={auditResource.reload} message={auditResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      {/* Immutability Banner (FR-AUD-02) */}
      <div className="admin-reveal surface-card flex items-start gap-3 rounded-2xl p-4">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
        <p className="t-muted text-xs leading-relaxed">
          <strong className="t-ink">Dəyişdirilməz Audit Jurnalı:</strong> Bu qeydlər yalnız oxumaq üçündür — redaktə və ya silmə əməliyyatı bağlıdır. Həssas şəxsi məlumatlar jurnalda düz mətnlə saxlanılmır.
        </p>
      </div>

      {/* Filters */}
      <section className="admin-reveal surface-card space-y-4 rounded-3xl p-4 sm:p-5">
        <SpringPillTabs
          ariaLabel="Audit module filter"
          value={moduleFilter}
          onChange={setModuleFilter}
          options={[
            { value: 'all', label: ad.common.all },
            { value: 'users', label: ad.nav.users },
            { value: 'matches', label: ad.nav.matches },
            { value: 'pitches', label: ad.nav.pitches },
            { value: 'ratings', label: ad.nav.ratings },
          ]}
        />

        <div className="relative">
          <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Aktor, əməliyyat, obyekt və ya səbəb axtar..."
            className="admin-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm"
          />
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          hasFilters={hasFilters}
          onClearFilters={() => {
            setModuleFilter('all');
            setSearch('');
          }}
        />
      ) : (
        <section className="admin-reveal space-y-3">
          {filtered.map((entry, idx) => (
            <AccordionItem
              key={entry.id}
              defaultOpen={idx === 0}
              title={`${entry.resourceLabel} · ${entry.resourceId}`}
              subtitle={`${entry.timestamp} · ${entry.actor}`}
              badge={
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-600">
                  {entry.action}
                </span>
              }
            >
              <div className="space-y-3 text-xs">
                <div>
                  <span className="t-muted font-semibold uppercase tracking-wider">Gerekçə / Səbəb:</span>
                  <p className="t-ink mt-1 text-sm">{entry.reason}</p>
                </div>

                <div>
                  <span className="t-muted font-semibold uppercase tracking-wider">Dəyişən sahələr:</span>
                  <div className="mt-2 space-y-1.5">
                    {entry.changedFields.map((ch) => (
                      <div
                        key={ch.field}
                        className="t-bg-soft t-border flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 font-mono text-xs"
                      >
                        <span className="t-ink font-semibold">{ch.field}</span>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-rose-600 line-through">
                            {ch.before}
                          </span>
                          <span className="t-muted">→</span>
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-600">
                            {ch.after}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </AccordionItem>
          ))}
        </section>
      )}
    </div>
  );
}
