'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Shield,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { type AdminGoalkeeperListing, type AdminMatch, type AdminRatingRecord, type AdminJoinRequest, type AdminUser } from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  EmptyState,
  ErrorState,
  GlowCard,
  SpringPillTabs,
  StatusBadge,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

type DateRangeKey = 'today' | 'd7' | 'd30' | 'custom';

export default function AdminOverviewPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, setViewState } = useAdmin();
  const ad = ADMIN_I18N[lang];
  const usersResource = useAdminResource<AdminUser[]>('users', []);
  const matchesResource = useAdminResource<AdminMatch[]>('matches', []);
  const requestsResource = useAdminResource<AdminJoinRequest[]>('requests', []);
  const goalkeepersResource = useAdminResource<AdminGoalkeeperListing[]>('goalkeepers', []);
  const ratingsResource = useAdminResource<AdminRatingRecord[]>('ratings', []);

  const [range, setRange] = useState<DateRangeKey>('d7');
  const [customFrom, setCustomFrom] = useState('2026-12-10');
  const [customTo, setCustomTo] = useState('2026-12-22');
  const [selectedKpi, setSelectedKpi] = useState<string>('open_matches');
  const [pinnedMatchId, setPinnedMatchId] = useState<string | null>(null);

  const series = useMemo(() => {
    const days = range === 'today' ? 1 : range === 'd30' ? 30 : range === 'custom' ? 13 : 7;
    const dates = Array.from({ length: days }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (days - index - 1));
      return date.toISOString().slice(0, 10);
    });
    return dates.map((date) => ({
      label: date.slice(5),
      users: usersResource.items.filter((item) => item.createdAt.startsWith(date)).length,
      matches: matchesResource.items.filter((item) => item.createdAt.startsWith(date)).length,
    }));
  }, [range, usersResource.items, matchesResource.items]);

  const kpis = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (range === 'today' ? 1 : range === 'd30' ? 30 : 7));
    const newUsers = usersResource.items.filter((item) => new Date(item.createdAt).getTime() >= cutoff.getTime()).length;
    const openMatches = matchesResource.items.filter((m) => m.status === 'open' || m.status === 'full').length;
    const pendingReqs = requestsResource.items.filter((r) => r.status === 'pending').length;
    const activeGks = goalkeepersResource.items.filter((g) => g.status === 'active').length;
    const reviewQueue = ratingsResource.items.filter((r) => r.isHidden).length + usersResource.items.filter((u) => u.status === 'suspended').length;

    return [
      {
        id: 'total_users',
        label: lang === 'en' ? 'Total Users' : lang === 'ru' ? 'Всего игроков' : 'Ümumi İstifadəçi',
        value: usersResource.items.length,
        delta: '',
        href: '/admin/users',
        icon: Users,
        tone: 'emerald' as const,
      },
      {
        id: 'new_users',
        label:
          lang === 'en'
            ? `New Users (${ad.dateRanges[range]})`
            : lang === 'ru'
              ? `Новые (${ad.dateRanges[range]})`
              : `Yeni İstifadəçi (${ad.dateRanges[range]})`,
        value: newUsers,
        delta: '',
        href: '/admin/users',
        icon: UserPlus,
        tone: 'emerald' as const,
      },
      {
        id: 'open_matches',
        label: lang === 'en' ? 'Active / Open Matches' : lang === 'ru' ? 'Открытые матчи' : 'Aktiv / Açıq Oyunlar',
        value: openMatches,
        delta: '',
        href: '/admin/matches?status=open',
        icon: CalendarDays,
        tone: 'emerald' as const,
      },
      {
        id: 'pending_requests',
        label: lang === 'en' ? 'Pending Join Requests' : lang === 'ru' ? 'Ожидающие заявки' : 'Gözləyən Sorğular',
        value: pendingReqs,
        delta: '',
        href: '/admin/requests?status=pending',
        icon: UserCheck,
        tone: 'amber' as const,
      },
      {
        id: 'active_gk',
        label: lang === 'en' ? 'Active GK Listings' : lang === 'ru' ? 'Активные вратари' : 'Aktiv Qapıçı Elanları',
        value: activeGks,
        delta: '',
        href: '/admin/goalkeepers?status=active',
        icon: Shield,
        tone: 'emerald' as const,
      },
      {
        id: 'moderation_queue',
        label: lang === 'en' ? 'Moderation & Review' : lang === 'ru' ? 'На модерации' : 'İncələmə Gözləyən',
        value: reviewQueue,
        delta: '',
        href: '/admin/goalkeepers?status=review',
        icon: AlertTriangle,
        tone: 'rose' as const,
      },
    ];
  }, [lang, range, ad.dateRanges, usersResource.items, matchesResource.items, requestsResource.items, goalkeepersResource.items, ratingsResource.items]);

  if (usersResource.loading || matchesResource.loading || requestsResource.loading || goalkeepersResource.loading || ratingsResource.loading || viewState === 'loading') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="surface-card rounded-3xl p-6">
              <div className="admin-skeleton h-4 w-32 rounded-md" />
              <div className="admin-skeleton mt-4 h-9 w-20 rounded-xl" />
              <div className="admin-skeleton mt-3 h-3 w-24 rounded-md" />
            </div>
          ))}
        </div>
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (usersResource.error || matchesResource.error || requestsResource.error || goalkeepersResource.error || ratingsResource.error || viewState === 'error') {
    return <ErrorState onRetry={() => { usersResource.reload(); matchesResource.reload(); requestsResource.reload(); goalkeepersResource.reload(); ratingsResource.reload(); setViewState('ready'); }} message={usersResource.error || matchesResource.error || requestsResource.error || goalkeepersResource.error || ratingsResource.error} />;
  }

  if (viewState === 'empty') {
    return <EmptyState hasFilters={false} />;
  }

  const maxUsers = Math.max(...series.map((s) => s.users), 1);
  const maxMatches = Math.max(...series.map((s) => s.matches), 1);

  const buildPolyline = (values: number[], maxVal: number) => {
    const w = 560;
    const h = 160;
    const padX = 24;
    const padY = 18;
    const stepX = values.length > 1 ? (w - padX * 2) / (values.length - 1) : 0;
    return values
      .map((v, i) => {
        const x = padX + i * stepX;
        const y = h - padY - (v / maxVal) * (h - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const userPoints = buildPolyline(series.map((s) => s.users), maxUsers);
  const matchPoints = buildPolyline(series.map((s) => s.matches), maxMatches);

  return (
    <div className="space-y-8">
      {/* Editorial Header + Date Range Spring Selector */}
      <section className="admin-reveal flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">
            SoccerFinder · {ad.brandBadge}
          </span>
          <h2 className="t-ink mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {lang === 'en' ? (
              <>
                Operations <span className="editorial-serif t-emerald text-[1.15em]">overview</span>
              </>
            ) : lang === 'ru' ? (
              <>
                Операционный <span className="editorial-serif t-emerald text-[1.15em]">обзор</span>
              </>
            ) : (
              <>
                Əməliyyatların <span className="editorial-serif t-emerald text-[1.15em]">ümumi mənzərəsi</span>
              </>
            )}
          </h2>
          <p className="t-muted mt-1 text-sm">
            {lang === 'en'
              ? 'Live platform health across players, matches, join requests, pitches, and moderation.'
              : lang === 'ru'
                ? 'Ключевые показатели по игрокам, матчам, заявкам, полям и модерации.'
                : 'Oyunçular, açıq oyunlar, qoşulma sorğuları, meydançalar və moderasiya üzrə cari göstəricilər.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SpringPillTabs
            ariaLabel="Date range"
            value={range}
            onChange={setRange}
            options={[
              { value: 'today', label: ad.dateRanges.today },
              { value: 'd7', label: ad.dateRanges.d7 },
              { value: 'd30', label: ad.dateRanges.d30 },
              { value: 'custom', label: ad.dateRanges.custom },
            ]}
          />
          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="admin-input rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums"
              />
              <span className="t-muted text-xs">—</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="admin-input rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums"
              />
            </div>
          )}
        </div>
      </section>

      {/* 6 Clickable KPI Glow Cards (FR-DASH-01 & FR-DASH-04 — zero reservations) */}
      <section className="admin-reveal grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const isSelected = selectedKpi === kpi.id;
          return (
            <GlowCard
              key={kpi.id}
              selected={isSelected}
              onClick={() => setSelectedKpi(kpi.id)}
              className="p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="t-muted text-xs font-semibold uppercase tracking-[0.14em]">
                  {kpi.label}
                </span>
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl ${
                    kpi.tone === 'amber'
                      ? 'bg-amber-500/15 text-amber-500'
                      : kpi.tone === 'rose'
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'bg-emerald-500/15 text-emerald-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div className="t-ink mt-3 flex items-baseline justify-between gap-2">
                <span className="tabular-nums text-4xl font-extrabold tracking-tight">
                  {kpi.value.toLocaleString('en-US')}
                </span>
                <Link
                  href={kpi.href}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500 hover:text-white"
                >
                  <span>{kpi.delta}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </GlowCard>
          );
        })}
      </section>

      {/* Trend Chart + Moderation Queue */}
      <section className="admin-reveal grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="surface-card rounded-3xl p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                <h3 className="t-ink text-base font-bold">
                  {lang === 'en'
                    ? 'New Users & Matches Trend'
                    : lang === 'ru'
                      ? 'Динамика пользователей и матчей'
                      : 'Yeni İstifadəçi və Oyun Trendi'}
                </h3>
              </div>
              <p className="t-muted mt-0.5 text-xs">
                {ad.dateRanges[range]} · {ad.common.bakuTimeNote}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="t-ink inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                {ad.nav.users}
              </span>
              <span className="t-muted inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                {ad.nav.matches}
              </span>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <svg viewBox="0 0 560 186" className="h-48 w-full min-w-[440px]" role="img" aria-label="Trend chart">
              <defs>
                <linearGradient id="sfAdminArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {[36, 80, 124, 158].map((y) => (
                <line
                  key={y}
                  x1="24"
                  y1={y}
                  x2="536"
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-400/20"
                  strokeDasharray="3 4"
                />
              ))}
              <polygon
                points={`24,158 ${userPoints} 536,158`}
                fill="url(#sfAdminArea)"
              />
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={userPoints}
              />
              <polyline
                fill="none"
                stroke="#64748B"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={matchPoints}
              />
              {series.map((pt, idx) => {
                const x = 24 + (series.length > 1 ? (512 / (series.length - 1)) * idx : 0);
                return (
                  <text
                    key={pt.label}
                    x={x}
                    y="178"
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {pt.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Moderation Attention Panel */}
        <div className="surface-card flex flex-col justify-between rounded-3xl p-6 xl:col-span-4">
          <div>
            <h3 className="t-ink text-base font-bold">
              {lang === 'en' ? 'Attention Needed' : lang === 'ru' ? 'Требует внимания' : 'Təcili Nəzarət Növbəsi'}
            </h3>
            <p className="t-muted mt-0.5 text-xs">
              {lang === 'en'
                ? 'Quick access to pending moderation items.'
                : lang === 'ru'
                  ? 'Быстрый переход к записям на проверке.'
                  : 'İncələmə və qərar gözləyən aktiv qeydlər.'}
            </p>

            <div className="mt-4 space-y-2.5">
              <Link
                href="/admin/requests"
                className="t-bg-soft t-border flex items-center justify-between rounded-2xl border px-4 py-3 transition hover:border-emerald-500/40"
              >
                <div>
                  <p className="t-ink text-xs font-bold">REQ-8841 · Elvin Qasımov</p>
                  <p className="t-muted text-[11px]">Gənclik Arena · 21:00 · GK</p>
                </div>
                <StatusBadge tone="amber" label={ad.status.pending} />
              </Link>

              <Link
                href="/admin/goalkeepers"
                className="t-bg-soft t-border flex items-center justify-between rounded-2xl border px-4 py-3 transition hover:border-emerald-500/40"
              >
                <div>
                  <p className="t-ink text-xs font-bold">GK-409 · Samir Nəcəfov</p>
                  <p className="t-muted text-[11px]">Xətai · 25 AZN / oyun</p>
                </div>
                <StatusBadge tone="amber" label={ad.status.review} />
              </Link>

              <Link
                href="/admin/ratings"
                className="t-bg-soft t-border flex items-center justify-between rounded-2xl border px-4 py-3 transition hover:border-emerald-500/40"
              >
                <div>
                  <p className="t-ink text-xs font-bold">RAT-896 · Orxan Səfərov (1★)</p>
                  <p className="t-muted text-[11px]">Aşağı reytinq şikayəti</p>
                </div>
                <StatusBadge tone="rose" label="1 ★" />
              </Link>
            </div>
          </div>

          <Link
            href="/admin/audit"
            className="btn-fill btn-fill-ink mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
          >
            <span>{ad.nav.audit}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Live Expanding Match Cards (Preserving SoccerFinder Match Card Identity) */}
      <section className="admin-reveal space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="t-ink text-lg font-extrabold tracking-tight">
              {lang === 'en' ? 'Active Matches Snapshot' : lang === 'ru' ? 'Активные матчи' : 'Aktiv Oyunlar (Canlı Görünüş)'}
            </h3>
            <p className="t-muted text-xs">
              {lang === 'en'
                ? 'Hover or click a card to inspect fill rate and organizer details.'
                : lang === 'ru'
                  ? 'Наведите или нажмите на карточку для просмотра заполняемости.'
                  : 'Doluluq və təşkilatçı məlumatlarını görmək üçün kartın üzərinə gəlin və ya klikləyin.'}
            </p>
          </div>
          <Link
            href="/admin/matches"
            className="btn-fill btn-fill-emerald rounded-full px-4 py-2 text-xs font-semibold"
          >
            {ad.nav.matches} →
          </Link>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
          {matchesResource.items.filter((item) => item.status === 'open' || item.status === 'full').slice(0, 3).map((m) => {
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
                      <span className="t-muted text-xs font-medium">{m.district}</span>
                    </div>
                    <h4 className="t-ink mt-1.5 text-lg font-bold">{m.venue}</h4>
                  </div>
                  <span className="t-bg-soft t-border t-ink tabular-nums rounded-xl border px-2.5 py-1 text-xs font-bold">
                    {m.format}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="t-bg-soft t-muted tabular-nums rounded-lg px-2.5 py-1 font-medium">
                    {m.matchDate} · {m.startTime}
                  </span>
                  <StatusBadge
                    tone={m.status === 'open' ? 'emerald' : m.status === 'full' ? 'neutral' : 'rose'}
                    label={ad.status[m.status]}
                  />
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
                            {m.filledPlayers}/{m.maxPlayers}
                          </span>
                          <span className="tabular-nums font-bold text-emerald-500">{fillPct}%</span>
                        </div>
                        <div className="t-bg-soft mt-1.5 h-2 w-full overflow-hidden rounded-full">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="t-muted">
                          <strong className="t-ink">{m.organizerName}</strong>
                        </span>
                        <span className="font-bold text-amber-500">{m.organizerRating.toFixed(1)} ★</span>
                      </div>
                      <Link
                        href="/admin/matches"
                        onClick={(e) => e.stopPropagation()}
                        className="btn-fill btn-fill-emerald block w-full rounded-full py-2 text-center text-xs font-semibold"
                      >
                        {ad.common.details}
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
