'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, LogIn, User as UserIcon } from 'lucide-react';
import { useApp } from './AppProviders';
import type { Lang } from '@/lib/types';

interface NavbarProps {
  onOpenCreate?: () => void;
  minimal?: boolean;
}

interface FeaturedMatch {
  venue: string;
  format: string;
  matchDate: string;
  time: string;
  goalkeeperCount: number;
  price: number;
  startsAt: number;
}

function getBakuDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Baku',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value),
  };
}

function getUpcomingFeaturedMatch(rows: unknown[]): FeaturedMatch | null {
  const today = getBakuDateParts();
  const todayDate = `${today.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;
  const tomorrowValue = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
  const tomorrowDate = `${tomorrowValue.getUTCFullYear()}-${String(tomorrowValue.getUTCMonth() + 1).padStart(2, '0')}-${String(tomorrowValue.getUTCDate()).padStart(2, '0')}`;

  const upcoming = rows.flatMap((value) => {
    if (!value || typeof value !== 'object') return [];
    const row = value as Record<string, unknown>;
    const time = String(row.start_time ?? row.time ?? '').slice(0, 5);
    const matchDate = typeof row.match_date === 'string'
      ? row.match_date.slice(0, 10)
      : row.day === 'tomorrow' ? tomorrowDate : todayDate;
    if (!/^\d{2}:\d{2}$/.test(time)) return [];

    const startsAt = Date.parse(`${matchDate}T${time}:00+04:00`);
    if (!Number.isFinite(startsAt) || startsAt <= Date.now()) return [];

    const roleCounts = (row.needed_role_counts ?? row.roleCounts) as Record<string, unknown> | undefined;
    const goalkeeperCount = Number(
      roleCounts?.gk ?? (row.role === 'gk' ? row.needed_count ?? (Number(row.max ?? 0) - Number(row.filled ?? 0)) : 0)
    );
    return [{
      venue: String(row.venue ?? ''),
      format: String(row.format ?? ''),
      matchDate,
      time,
      goalkeeperCount: Number.isFinite(goalkeeperCount) ? goalkeeperCount : 0,
      price: Number(row.price_per_player ?? row.price ?? 0),
      startsAt,
    }];
  });

  return upcoming.sort((a, b) => a.startsAt - b.startsAt)[0] ?? null;
}

export function Navbar({ onOpenCreate, minimal = false }: NavbarProps) {
  const { lang, setLang, t, theme, toggleTheme, user, notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const navCopy = {
    az: { pitchesBooking: 'Meydança rezervasiyası', keepers: 'Təcili qapıçı', profile: 'Profilim', auth: 'Giriş / Qeydiyyat', signIn: 'Daxil ol', notifications: 'Bildirişlər', readAll: 'Hamısını oxu', noNotifications: 'Yeni bildiriş yoxdur.', reserve: 'Rezerv et', menu: 'Menyu', language: 'Dil seçimi', theme: 'Tema dəyişdir', nav: 'Əsas naviqasiya', submenu: 'Alt menyu' },
    en: { pitchesBooking: 'Pitch booking', keepers: 'Urgent goalkeeper', profile: 'My profile', auth: 'Sign in / Register', signIn: 'Sign in', notifications: 'Notifications', readAll: 'Mark all as read', noNotifications: 'No new notifications.', reserve: 'Book now', menu: 'Menu', language: 'Choose language', theme: 'Change theme', nav: 'Main navigation', submenu: 'Submenu' },
    ru: { pitchesBooking: 'Бронирование поля', keepers: 'Срочно нужен вратарь', profile: 'Мой профиль', auth: 'Вход / Регистрация', signIn: 'Войти', notifications: 'Уведомления', readAll: 'Прочитать все', noNotifications: 'Нет новых уведомлений.', reserve: 'Забронировать', menu: 'Меню', language: 'Выбор языка', theme: 'Сменить тему', nav: 'Основная навигация', submenu: 'Подменю' },
  }[lang];
  const contactLabel = lang === 'en' ? 'Contact' : lang === 'ru' ? 'Контакты' : 'Əlaqə';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaType, setMegaType] = useState<'matches' | 'pitches' | null>(null);
  const [megaStyle, setMegaStyle] = useState<React.CSSProperties>({});
  const [notifOpen, setNotifOpen] = useState(false);
  const [featuredMatch, setFeaturedMatch] = useState<FeaturedMatch | null>(null);
  const [contactOpen, setContactOpen] = useState(false);

  const megaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaContentRef = useRef<HTMLDivElement | null>(null);
  const langGroupRef = useRef<HTMLDivElement | null>(null);
  const langThumbRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const loadFeaturedMatch = async () => {
      try {
        const response = await fetch('/api/matches', { cache: 'no-store' });
        if (!response.ok) throw new Error('Could not load matches');
        const data = await response.json();
        if (active) setFeaturedMatch(getUpcomingFeaturedMatch(Array.isArray(data.matches) ? data.matches : []));
      } catch {
        if (active) setFeaturedMatch(null);
      }
    };

    void loadFeaturedMatch();
    const interval = window.setInterval(() => void loadFeaturedMatch(), 60_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  // Move spring pill indicator on language change / resize
  useEffect(() => {
    const updatePill = () => {
      const group = langGroupRef.current;
      const thumb = langThumbRef.current;
      if (!group || !thumb) return;
      const active = group.querySelector(`[data-lang="${lang}"]`) as HTMLButtonElement | null;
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

  // Close notifications dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const openMega = (type: 'matches' | 'pitches', trigger: HTMLElement) => {
    if (megaTimerRef.current) clearTimeout(megaTimerRef.current);
    const width = type === 'matches' ? 560 : 480;
    const rect = trigger.getBoundingClientRect();
    const targetX = Math.max(
      16,
      Math.min(window.innerWidth - width - 16, rect.left + rect.width / 2 - width / 2)
    );
    setMegaType(type);
    setMegaStyle({
      ['--morph-w' as string]: `${width}px`,
      ['--morph-x' as string]: `${targetX}px`,
      ['--morph-h' as string]: type === 'matches' ? '268px' : '244px',
    });
  };

  useEffect(() => {
    if (megaType && megaContentRef.current) {
      const h = megaContentRef.current.scrollHeight;
      if (h > 40) {
        setMegaStyle((prev) => ({ ...prev, ['--morph-h' as string]: `${h}px` }));
      }
    }
  }, [megaType, lang]);

  const closeMegaDelayed = () => {
    megaTimerRef.current = setTimeout(() => setMegaType(null), 140);
  };

  const handleCreate = () => {
    if (onOpenCreate) {
      onOpenCreate();
    } else {
      window.location.href = '/#oyunlar';
    }
  };

  return (
    <>
      <header className="site-navbar sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand Logo (Emerald Pin + Soccer Ball SVG + Wordmark) */}
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <img
              src="/icons/icon-emerald.png"
              alt=""
              width={36}
              height={36}
              aria-hidden="true"
              className="brand-icon h-9 w-9 shrink-0 object-contain"
            />
            <span className="t-ink text-lg tracking-tight sm:text-xl">
              <span className="font-normal">Soccer</span>
              <span className="font-bold">Finder</span>
            </span>
          </Link>

          {/* Center Navigation (Oyunlar & Meydançalar -> Morphing Mega Menu; Bələdçi -> direct link) */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label={navCopy.nav}>
            <button
              type="button"
              onMouseEnter={(e) => openMega('matches', e.currentTarget)}
              onFocus={(e) => openMega('matches', e.currentTarget)}
              onMouseLeave={closeMegaDelayed}
              className="mega-trigger t-muted inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition hover:bg-emerald-500/10 hover:text-emerald-500"
            >
              <span>{t.nav_matches}</span>
              <svg className="h-3.5 w-3.5 opacity-60" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            <Link
              href="/qapicilar"
              onMouseEnter={() => setMegaType(null)}
              className="t-muted inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition hover:bg-emerald-500/10 hover:text-emerald-500"
            >
              {navCopy.keepers}
            </Link>

            <Link
              href={minimal ? '/#beledci' : '#beledci'}
              onMouseEnter={() => setMegaType(null)}
              className="t-muted inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition hover:bg-emerald-500/10 hover:text-emerald-500"
            >
              {t.nav_guide}
            </Link>
            <div className="relative">
              <button
                type="button"
                aria-expanded={contactOpen}
                onClick={() => { setMegaType(null); setContactOpen((open) => !open); }}
                className="t-muted inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition hover:bg-emerald-500/10 hover:text-emerald-500"
              >
                {contactLabel}
              </button>
              {contactOpen && (
                <div className="surface-card absolute right-0 top-full z-[70] mt-2 min-w-64 rounded-2xl p-2 shadow-xl">
                  <a href="mailto:soccerfinder1@gmail.com" className="mobile-link t-ink block rounded-xl px-3 py-2.5 text-sm hover:bg-emerald-500/10">
                    soccerfinder1@gmail.com
                  </a>
                  <a href="tel:+994503110477" className="mobile-link t-ink block rounded-xl px-3 py-2.5 text-sm hover:bg-emerald-500/10">
                    +994 50 311 04 77
                  </a>
                </div>
              )}
            </div>
          </nav>

          {/* Right Controls: AZ/EN/RU Pill + Spring Theme Toggle + Notifications/Auth + "+ Yarat" CTA */}
          <div className="hidden items-center gap-2.5 md:flex">
            {/* Language Switcher */}
            <div ref={langGroupRef} id="langToggle" data-control="language" className="spring-pill-group" role="group" aria-label={navCopy.language}>
              <div ref={langThumbRef} className="spring-pill-thumb" />
              {(['az', 'en', 'ru'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  data-lang={code}
                  onClick={() => setLang(code)}
                  className={`relative z-10 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    lang === code ? 't-ink' : 't-muted'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Dark / Light Spring Theme Toggle */}
            <button
              id="themeToggleBtn"
              type="button"
              onClick={toggleTheme}
              className="theme-toggle-btn"
              role="switch"
              aria-checked={theme === 'dark'}
              aria-label={navCopy.theme}
            >
              <span className="theme-toggle-thumb" />
              <svg className="relative z-10 h-3.5 w-3.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path
                  strokeLinecap="round"
                  d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"
                />
              </svg>
              <svg className="relative z-10 h-3.5 w-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            </button>

            {/* Notifications Bell (visible when signed in) */}
            {user && (
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label={navCopy.notifications}
                  className="t-muted t-border relative inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border transition hover:border-emerald-500/40 hover:text-emerald-500"
                  style={{ background: 'var(--bg-pill-track)' }}
                >
                  <Bell className="h-3.5 w-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    className="surface-card absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl p-3"
                    style={{ zIndex: 70 }}
                  >
                    <div className="t-border flex items-center justify-between border-b pb-2">
                      <span className="t-ink text-xs font-bold">{navCopy.notifications}</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-semibold text-emerald-500 hover:underline"
                        >
                          {navCopy.readAll}
                        </button>
                      )}
                    </div>
                    <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="t-muted py-4 text-center text-xs">{navCopy.noNotifications}</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full rounded-xl p-2.5 text-left transition hover:bg-emerald-500/10 ${
                              n.is_read ? 'opacity-70' : 'bg-emerald-500/5'
                            }`}
                          >
                            <div className="t-ink text-xs font-semibold">{n.title}</div>
                            <div className="t-muted mt-0.5 text-[11px] leading-snug">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Compact Auth / Profile Icon Pill */}
            <Link
              href={user ? '/profile' : '/login'}
              aria-label={user ? navCopy.profile : navCopy.signIn}
              title={user ? navCopy.profile : navCopy.signIn}
              className="t-muted t-border inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border transition hover:border-emerald-500/40 hover:text-emerald-500"
              style={{ background: 'var(--bg-pill-track)' }}
            >
              {user ? <UserIcon className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
            </Link>

            {/* Primary "+ Yarat" Pill Button */}
            <button
              id="navCreateBtn"
              type="button"
              onClick={handleCreate}
              className="btn-fill btn-fill-ink inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold sm:text-sm"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              <span>{t.cta_create}</span>
            </button>
          </div>

          {/* Mobile Controls: account shortcut, theme toggle, and menu */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              href={user ? '/profile' : '/login'}
              aria-label={user ? navCopy.profile : navCopy.signIn}
              title={user ? navCopy.profile : navCopy.signIn}
              className="t-emerald t-border inline-flex h-10 items-center gap-1.5 rounded-full border bg-emerald-500/10 px-3 text-xs font-semibold"
            >
              {user ? <UserIcon className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              <span>{user ? (lang === 'en' ? 'Profile' : lang === 'ru' ? 'Профиль' : 'Profil') : (lang === 'en' ? 'Sign in' : lang === 'ru' ? 'Войти' : 'Giriş')}</span>
            </Link>
            <button
              id="mobileThemeBtn"
              type="button"
              onClick={toggleTheme}
              className="theme-toggle-btn"
              role="switch"
              aria-checked={theme === 'dark'}
              aria-label={navCopy.theme}
            >
              <span className="theme-toggle-thumb" />
              <svg className="relative z-10 h-3.5 w-3.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path strokeLinecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2" />
              </svg>
              <svg className="relative z-10 h-3.5 w-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            </button>

            <button
              id="mobileMenuBtn"
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="surface-card t-ink inline-flex items-center justify-center rounded-xl p-2"
              aria-label={navCopy.menu}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Responsive Menu */}
        <div
          id="mobileDrawer"
          className={`t-border border-t px-4 pb-5 pt-4 md:hidden ${mobileOpen ? '' : 'hidden'}`}
          style={{ background: 'var(--bg-mega)' }}
        >
          <div className="t-border flex items-center justify-between border-b pb-3.5">
            <span className="t-muted text-xs font-semibold uppercase tracking-wider">{t.lang_label}</span>
            <div className="flex gap-1.5">
              {(['az', 'en', 'ru'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={
                    lang === code
                      ? 'mobile-lang-btn rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500'
                      : 'mobile-lang-btn t-border t-muted rounded-full border px-3 py-1 text-xs font-semibold'
                  }
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <nav className="mt-3 flex flex-col gap-1">
            <Link href={minimal ? '/#oyunlar' : '#oyunlar'} onClick={() => setMobileOpen(false)} className="mobile-link t-ink rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-emerald-500/10">
              {t.nav_matches}
            </Link>
            <Link href="/qapicilar" onClick={() => setMobileOpen(false)} className="mobile-link t-ink rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-emerald-500/10">
              {navCopy.keepers}
            </Link>
            <Link href={minimal ? '/#beledci' : '#beledci'} onClick={() => setMobileOpen(false)} className="mobile-link t-ink rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-emerald-500/10">
              {t.nav_guide}
            </Link>
            <Link href={user ? '/profile' : '/login'} onClick={() => setMobileOpen(false)} className="mobile-link t-emerald rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-emerald-500/10">
              {user ? navCopy.profile : navCopy.auth}
            </Link>
          </nav>
          <button
            id="mobileCreateBtn"
            type="button"
            onClick={() => {
              setMobileOpen(false);
              handleCreate();
            }}
            className="btn-fill btn-fill-ink mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-semibold"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>{t.cta_create}</span>
          </button>
          <div className="t-border mt-4 border-t pt-4">
            <h2 className="t-muted text-xs font-semibold uppercase tracking-wider">{contactLabel}</h2>
            <div className="mt-2 flex flex-col gap-1">
              <a href="mailto:soccerfinder1@gmail.com" className="mobile-link t-ink rounded-xl px-3 py-2 text-sm hover:bg-emerald-500/10">
                soccerfinder1@gmail.com
              </a>
              <a href="tel:+994503110477" className="mobile-link t-ink rounded-xl px-3 py-2 text-sm hover:bg-emerald-500/10">
                +994 50 311 04 77
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Shared Morphing Mega Menu Shell */}
      <div
        id="megaShell"
        role="region"
        aria-label={navCopy.submenu}
        className={megaType ? 'is-open' : ''}
        style={megaStyle}
        onMouseEnter={() => {
          if (megaTimerRef.current) clearTimeout(megaTimerRef.current);
        }}
        onMouseLeave={closeMegaDelayed}
      >
        <div ref={megaContentRef} id="megaContent" className="p-5">
          {megaType === 'matches' && (
            <div className="grid grid-cols-12 gap-5">
              <div className="col-span-7 space-y-1">
                {t.mega.matches.links.map((l) => (
                  <Link
                    key={l.title}
                    href={l.href.startsWith('#') && minimal ? `/${l.href}` : l.href}
                    onClick={() => setMegaType(null)}
                    className="mega-link block rounded-2xl p-2.5 transition hover:bg-emerald-500/10"
                  >
                    <div className="t-ink text-sm font-semibold">{l.title}</div>
                    <div className="t-muted text-xs">{l.desc}</div>
                  </Link>
                ))}
              </div>
              <div className="col-span-5 flex flex-col justify-between rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                <div>
                  <span className="inline-flex rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
                    {t.mega.matches.featuredLabel}
                  </span>
                  <div className="t-ink mt-2.5 text-sm font-bold">
                    {featuredMatch ? `${featuredMatch.venue} · ${featuredMatch.format}` : t.mega.matches.featuredEmpty}
                  </div>
                  {featuredMatch && (
                    <div className="t-muted mt-1 text-xs">
                      {new Intl.DateTimeFormat(lang === 'az' ? 'az-AZ' : lang === 'ru' ? 'ru-RU' : 'en-GB', {
                        day: 'numeric',
                        month: 'short',
                        timeZone: 'Asia/Baku',
                      }).format(new Date(`${featuredMatch.matchDate}T12:00:00+04:00`))} · {featuredMatch.time}
                      {featuredMatch.goalkeeperCount > 0 && ` · ${featuredMatch.goalkeeperCount} ${lang === 'en' ? 'Goalkeeper' : lang === 'ru' ? 'вратарь' : 'Qapıçı'}`}
                      {featuredMatch.price > 0 && ` · ${featuredMatch.price} AZN`}
                    </div>
                  )}
                </div>
                <Link
                  href={minimal ? '/#oyunlar' : '#oyunlar'}
                  onClick={() => setMegaType(null)}
                  className="mega-link mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:underline"
                >
                  {t.join_btn} →
                </Link>
              </div>
            </div>
          )}

          {megaType === 'pitches' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {t.mega.pitches.districts.map((d) => (
                  <Link
                    key={d.title}
                    href={minimal ? '/#meydancalar' : '#meydancalar'}
                    onClick={() => setMegaType(null)}
                    className="mega-link rounded-2xl p-2.5 transition hover:bg-emerald-500/10"
                  >
                    <div className="t-ink text-sm font-semibold">{d.title}</div>
                    <div className="t-muted text-xs">{d.desc}</div>
                  </Link>
                ))}
              </div>
              <div className="t-bg-soft t-border flex items-center justify-between gap-3 rounded-2xl border p-3.5">
                <div>
                  <div className="t-ink text-xs font-bold">{t.mega.pitches.infoTitle}</div>
                  <div className="t-muted mt-0.5 text-xs">{t.mega.pitches.infoDesc}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
