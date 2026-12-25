'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { Lang } from '@/lib/types';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { type AdminJoinRequest, type AdminMatch, type AdminPitch, type AdminUser } from '@/lib/admin-mock-data';
import { useAdmin, useAdminResource, type AdminViewState } from './AdminContext';
import { SoccerFinderBrand, ToastContainer } from './AdminUI';

interface NavItem {
  key: keyof (typeof ADMIN_I18N)['az']['nav'];
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', href: '/admin', icon: LayoutDashboard },
  { key: 'users', href: '/admin/users', icon: Users },
  { key: 'matches', href: '/admin/matches', icon: CalendarDays },
  { key: 'requests', href: '/admin/requests', icon: UserCheck },
  { key: 'pitches', href: '/admin/pitches', icon: MapPin },
  { key: 'reservations', href: '/admin/reservations', icon: CalendarDays },
  { key: 'goalkeepers', href: '/admin/goalkeepers', icon: Shield },
  { key: 'ratings', href: '/admin/ratings', icon: Star },
  { key: 'notifications', href: '/admin/notifications', icon: Bell },
  { key: 'audit', href: '/admin/audit', icon: FileText },
  { key: 'settings', href: '/admin/settings', icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, theme, toggleTheme } = useApp();
  const { viewState, setViewState, toasts, dismissToast } = useAdmin();
  const usersResource = useAdminResource<AdminUser[]>('users', []);
  const matchesResource = useAdminResource<AdminMatch[]>('matches', []);
  const pitchesResource = useAdminResource<AdminPitch[]>('pitches', []);
  const requestsResource = useAdminResource<AdminJoinRequest[]>('requests', []);
  const pendingRequestsCount = requestsResource.items.filter((request) => request.status === 'pending').length;
  const ad = ADMIN_I18N[lang];

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => undefined);
    router.replace('/admin/login');
    router.refresh();
  };

  // Morphing Dropdown (shared floating glass shell for Search / UI State / Profile)
  const [morphPanel, setMorphPanel] = useState<'search' | 'state' | 'profile' | null>(null);
  const morphContainerRef = useRef<HTMLDivElement | null>(null);

  // Spring pill for AZ/EN/RU
  const langGroupRef = useRef<HTMLDivElement | null>(null);
  const langThumbRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updatePill = () => {
      const group = langGroupRef.current;
      const thumb = langThumbRef.current;
      if (!group || !thumb) return;
      const active = group.querySelector(`[data-admin-lang="${lang}"]`) as HTMLButtonElement | null;
      if (!active) return;
      thumb.style.width = `${active.offsetWidth}px`;
      thumb.style.transform = `translateX(${active.offsetLeft - 3}px)`;
    };
    const raf = requestAnimationFrame(updatePill);
    window.addEventListener('resize', updatePill);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePill);
    };
  }, [lang]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (morphContainerRef.current && !morphContainerRef.current.contains(e.target as Node)) {
        setMorphPanel(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    setMobileDrawerOpen(false);
    setMorphPanel(null);
  }, [pathname]);

  const activeNav = useMemo(() => {
    if (pathname === '/admin') return NAV_ITEMS[0];
    return NAV_ITEMS.find((item) => item.href !== '/admin' && pathname.startsWith(item.href)) ?? NAV_ITEMS[0];
  }, [pathname]);

  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const users = usersResource.items.filter(
      (u) => u.fullName.toLowerCase().includes(q) || u.id.toLowerCase().includes(q)
    )
      .slice(0, 2)
      .map((u) => ({ id: u.id, label: u.fullName, sub: `${u.district} · ${u.id}`, href: '/admin/users' }));
    const matches = matchesResource.items.filter(
      (m) => m.venue.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)
    )
      .slice(0, 2)
      .map((m) => ({
        id: m.id,
        label: m.venue,
        sub: `${m.matchDate} ${m.startTime} · ${m.format}`,
        href: '/admin/matches',
      }));
    const pitches = pitchesResource.items.filter(
      (p) => p.name.toLowerCase().includes(q) || p.district.toLowerCase().includes(q)
    )
      .slice(0, 2)
      .map((p) => ({ id: p.id, label: p.name, sub: `${p.district} · ${p.pricePerHour} AZN`, href: '/admin/pitches' }));
    return [...users, ...matches, ...pitches];
  }, [searchQuery, usersResource.items, matchesResource.items, pitchesResource.items]);

  // Bypass shell for standalone auth/403 preview screens
  if (pathname === '/admin/login' || pathname === '/admin/forbidden') {
    return (
      <>
        {children}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const morphWidth = morphPanel === 'search' ? 360 : morphPanel === 'state' ? 270 : 260;

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-canvas)' }}>
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`admin-glass-rail fixed inset-y-0 left-0 z-40 hidden flex-col border-r lg:flex ${
          collapsed ? 'w-[84px]' : 'w-[264px]'
        }`}
      >
        <div className="t-border flex h-[68px] items-center justify-between border-b px-4">
          <Link href="/admin" className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <SoccerFinderBrand compact={collapsed} badge={ad.brandBadge} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="t-muted rounded-full p-1.5 transition hover:bg-emerald-500/10 hover:text-emerald-500"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? ad.nav[item.key] : undefined}
                className={`group relative flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-600 shadow-sm'
                    : 't-muted hover:bg-emerald-500/10 hover:text-emerald-600'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-emerald-500' : ''}`} />
                  {!collapsed && <span className="truncate">{ad.nav[item.key]}</span>}
                </span>
                {!collapsed && item.href === '/admin/requests' && pendingRequestsCount > 0 && (
                  <span className="tabular-nums rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white" aria-label={`${pendingRequestsCount} pending requests`}>
                    {pendingRequestsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer: Admin identity, Theme toggle, Home shortcut, Logout */}
        <div className="t-border space-y-2.5 border-t p-3">
          {!collapsed && (
            <div className="t-bg-soft t-border flex items-center justify-between rounded-2xl border px-3 py-2.5">
              <div className="min-w-0">
                <p className="t-ink truncate text-xs font-bold">admin@soccerfinder.az</p>
                <p className="t-muted text-[11px]">{ad.adminRole}</p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="theme-toggle-btn shrink-0 scale-90"
                role="switch"
                aria-checked={theme === 'dark'}
                aria-label="Theme"
              >
                <span className="theme-toggle-thumb" />
                <svg className="relative z-10 h-3.5 w-3.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4" />
                  <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
                </svg>
                <svg className="relative z-10 h-3.5 w-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              </button>
            </div>
          )}

          <div className={`flex gap-2 ${collapsed ? 'flex-col items-center' : ''}`}>
            <Link
              href="/"
              title={ad.backToApp}
              className="surface-card t-muted flex flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold transition hover:border-emerald-500/40 hover:text-emerald-500"
            >
              <Home className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{ad.backToApp}</span>}
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title={ad.logout}
              className="surface-card t-muted flex items-center justify-center rounded-2xl px-3 py-2 text-xs font-semibold transition hover:border-rose-500/40 hover:text-rose-500"
            >
              <LogOut className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div
          className="modal-overlay fixed inset-0 z-[70] flex lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="admin-glass-rail t-border flex h-full w-[280px] max-w-[85vw] flex-col border-r">
            <div className="t-border flex h-[64px] items-center justify-between border-b px-4">
              <SoccerFinderBrand badge={ad.brandBadge} />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="t-muted rounded-full p-2"
                aria-label={ad.common.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-emerald-500/15 text-emerald-600' : 't-muted'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{ad.nav[item.key]}</span>
                    </span>
                    {item.href === '/admin/requests' && pendingRequestsCount > 0 && (
                      <span className="tabular-nums rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white" aria-label={`${pendingRequestsCount} pending requests`}>
                        {pendingRequestsCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
            <div className="t-border space-y-2 border-t p-3 [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
              <Link
                href="/"
                className="surface-card t-ink flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold"
              >
                <Home className="h-4 w-4 text-emerald-500" />
                <span>{ad.backToApp}</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="surface-card flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold text-rose-500"
              >
                <LogOut className="h-4 w-4" />
                <span>{ad.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-300 ${
          collapsed ? 'lg:pl-[84px]' : 'lg:pl-[264px]'
        }`}
      >
        {/* Sticky Liquid Glass Top Bar */}
        <header className="site-navbar sticky top-0 z-30">
          <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open menu"
                className="t-muted t-border inline-flex h-10 w-10 items-center justify-center rounded-2xl border lg:hidden"
                style={{ background: 'var(--bg-pill-track)' }}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="t-muted flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]">
                  <Link href="/admin" className="hover:text-emerald-500">
                    SoccerFinder
                  </Link>
                  <span>/</span>
                  <span className="truncate text-emerald-500">{ad.nav[activeNav.key]}</span>
                </div>
                <h1 className="t-ink truncate text-base font-extrabold tracking-tight sm:text-lg">
                  {ad.nav[activeNav.key]}
                </h1>
              </div>
            </div>

            {/* Right Controls + Shared Morphing Dropdown Container */}
            <div ref={morphContainerRef} className="relative flex items-center gap-2 sm:gap-2.5">
              {/* Global Search Trigger */}
              <div className="relative hidden md:block">
                <Search className="t-muted pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setMorphPanel('search')}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setMorphPanel('search');
                  }}
                  placeholder={ad.searchPlaceholder}
                  className="admin-input w-56 rounded-full py-2 pl-9 pr-4 text-xs font-medium lg:w-72"
                />
              </div>

              {/* UI State Preview Trigger (Normal / Loading / Empty / Error) */}
              <button
                type="button"
                onClick={() => setMorphPanel((p) => (p === 'state' ? null : 'state'))}
                className={`t-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  viewState !== 'ready'
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-600'
                    : 't-muted hover:border-emerald-500/40 hover:text-emerald-500'
                }`}
                style={viewState === 'ready' ? { background: 'var(--bg-pill-track)' } : undefined}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{ad.states[viewState]}</span>
              </button>

              {/* AZ / EN / RU Spring Pill */}
              <div
                ref={langGroupRef}
                data-control="language"
                className="spring-pill-group hidden sm:inline-flex"
                role="group"
                aria-label="Language"
              >
                <div ref={langThumbRef} className="spring-pill-thumb" />
                {(['az', 'en', 'ru'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    data-admin-lang={code}
                    onClick={() => setLang(code)}
                    className={`relative z-10 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      lang === code ? 't-ink' : 't-muted'
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Spring Theme Toggle (Mobile/Tablet visible) */}
              <button
                type="button"
                onClick={toggleTheme}
                className="theme-toggle-btn lg:hidden"
                role="switch"
                aria-checked={theme === 'dark'}
                aria-label="Theme"
              >
                <span className="theme-toggle-thumb" />
                <svg className="relative z-10 h-3.5 w-3.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4" />
                  <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
                </svg>
                <svg className="relative z-10 h-3.5 w-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              </button>

              {/* Profile Morph Trigger */}
              <button
                type="button"
                onClick={() => setMorphPanel((p) => (p === 'profile' ? null : 'profile'))}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-extrabold text-emerald-600 ring-1 ring-emerald-500/25 transition hover:bg-emerald-500/25"
                aria-label="Admin menu"
              >
                AD
              </button>

              {/* Shared Morphing Glass Popover Shell */}
              <div
                className={`admin-morph-shell absolute right-0 top-[calc(100%+10px)] z-50 ${
                  morphPanel ? 'pointer-events-auto opacity-100 translate-y-0 scale-100' : 'pointer-events-none opacity-0 -translate-y-2 scale-[0.97]'
                }`}
                style={{ width: `min(${morphWidth}px, calc(100vw - 2rem))` }}
              >
                {morphPanel === 'search' && (
                  <div className="p-3.5">
                    <p className="t-muted px-2 text-[11px] font-bold uppercase tracking-[0.14em]">
                      {searchQuery.trim() ? ad.common.search : ad.quickActions}
                    </p>
                    <div className="mt-2 space-y-1">
                      {searchQuery.trim() ? (
                        searchHits.length > 0 ? (
                          searchHits.map((hit) => (
                            <button
                              key={hit.id}
                              type="button"
                              onClick={() => {
                                setMorphPanel(null);
                                router.push(hit.href);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-emerald-500/10"
                            >
                              <div>
                                <p className="t-ink text-xs font-bold">{hit.label}</p>
                                <p className="t-muted text-[11px]">{hit.sub}</p>
                              </div>
                              <ChevronRight className="t-muted h-3.5 w-3.5" />
                            </button>
                          ))
                        ) : (
                          <p className="t-muted px-3 py-4 text-center text-xs">{ad.common.noFilterMatches}</p>
                        )
                      ) : (
                        [
                          { label: ad.nav.matches, href: '/admin/matches' },
                          { label: ad.nav.requests, href: '/admin/requests' },
                          { label: ad.nav.pitches, href: '/admin/pitches' },
                          { label: ad.nav.audit, href: '/admin/audit' },
                        ].map((q) => (
                          <button
                            key={q.href}
                            type="button"
                            onClick={() => {
                              setMorphPanel(null);
                              router.push(q.href);
                            }}
                            className="t-ink flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition hover:bg-emerald-500/10 hover:text-emerald-500"
                          >
                            <span>{q.label}</span>
                            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {morphPanel === 'state' && (
                  <div className="p-3.5">
                    <p className="t-muted px-2 text-[11px] font-bold uppercase tracking-[0.14em]">
                      {ad.previewStateLabel}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {(['ready', 'loading', 'empty', 'error'] as AdminViewState[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setViewState(st);
                            setMorphPanel(null);
                          }}
                          className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                            viewState === st
                              ? 'bg-emerald-500 text-white'
                              : 't-bg-soft t-ink hover:bg-emerald-500/15'
                          }`}
                        >
                          {ad.states[st]}
                        </button>
                      ))}
                    </div>
                    <div className="t-border mt-3 flex gap-1.5 border-t pt-3">
                      <Link
                        href="/admin/login"
                        className="t-bg-soft t-muted flex-1 rounded-xl px-2.5 py-1.5 text-center text-[11px] font-semibold hover:text-emerald-500"
                      >
                        Login UI
                      </Link>
                      <Link
                        href="/admin/forbidden"
                        className="t-bg-soft t-muted flex-1 rounded-xl px-2.5 py-1.5 text-center text-[11px] font-semibold hover:text-rose-500"
                      >
                        403 UI
                      </Link>
                    </div>
                  </div>
                )}

                {morphPanel === 'profile' && (
                  <div className="p-3.5">
                    <div className="px-2 pb-2.5">
                      <p className="t-ink text-sm font-bold">admin@soccerfinder.az</p>
                      <p className="t-muted text-xs">{ad.adminRole}</p>
                    </div>
                    <div className="t-border space-y-1 border-t pt-2">
                      <Link
                        href="/admin/settings"
                        className="t-ink flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition hover:bg-emerald-500/10"
                      >
                        <Settings className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{ad.nav.settings}</span>
                      </Link>
                      <Link
                        href="/"
                        className="t-ink flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition hover:bg-emerald-500/10"
                      >
                        <Home className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{ad.backToApp}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{ad.logout}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="t-muted inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />
              <span>{ad.common.bakuTimeNote}</span>
            </span>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-600">
              {usersResource.loading || matchesResource.loading ? 'Məlumatlar yüklənir…' : 'Canlı məlumatlar'}
            </span>
          </div>
          {children}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
