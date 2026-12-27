'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useApp } from './AppProviders';
import { roleLabel } from '@/lib/i18n';
import { formatMatchDate, getBakuDate } from '@/lib/match-date';
import { BAKU_DISTRICTS } from '@/lib/seed-data';
import type { LiveMetrics, MatchFormat, MatchItem, PitchItem, SkillLevel } from '@/lib/types';
import { Navbar } from './Navbar';
import { HeroCanvas } from './HeroCanvas';

function getBakuTimeAfter(minutes: number) {
  const requestedTime = Date.now() + minutes * 60_000;
  const roundedTime = Math.ceil(requestedTime / 60_000) * 60_000;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date(roundedTime));
}

function skillLevelLabel(lang: 'az' | 'en' | 'ru', level: SkillLevel) {
  if (lang === 'en') return level === 'professional' ? 'Professional' : level === 'intermediate' ? 'Intermediate' : 'Amateur';
  if (lang === 'ru') return level === 'professional' ? 'Профессионал' : level === 'intermediate' ? 'Средний' : 'Любитель';
  return level === 'professional' ? 'Peşəkar' : level === 'intermediate' ? 'Orta' : 'Həvəskar';
}

interface LandingPageClientProps {
  initialMatches: MatchItem[];
  initialPitches: PitchItem[];
  initialMetrics: LiveMetrics;
  usingSupabase: boolean;
}

interface JoinedMatchRequest {
  id: string;
  status: 'pending' | 'accepted';
  role: 'gk' | 'def' | 'fwd' | 'player';
  matches: {
    venue: string;
    district: string;
    match_date: string;
    start_time: string;
    format: MatchFormat;
    price_per_player: number;
    required_skill_level: SkillLevel | null;
    needed_role_counts: Record<'gk' | 'def' | 'fwd' | 'player', number> | null;
    needed_count: number;
    organizer_id: string | null;
    filled_players: number;
    max_players: number;
    organizer_name: string | null;
    organizer_rating: string | null;
    amenities: string[] | null;
    is_urgent: boolean;
  } | null;
}

export function LandingPageClient({
  initialMatches,
  initialPitches,
  initialMetrics,
  usingSupabase,
}: LandingPageClientProps) {
  const { lang, t, user } = useApp();
  const searchParams = useSearchParams();
  const authError = searchParams.get('error');
  const authErrorCode = searchParams.get('error_code');

  const [matches, setMatches] = useState<MatchItem[]>(initialMatches);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [pitches] = useState<PitchItem[]>(initialPitches);
  const [metrics] = useState<LiveMetrics>(initialMetrics);

  const [activeFormat, setActiveFormat] = useState<'all' | MatchFormat>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [myGamesOnly, setMyGamesOnly] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchItem | null>(null);
  const [pinnedMatchId, setPinnedMatchId] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  // Pitch hover preview card state
  const [hoveredPitch, setHoveredPitch] = useState<PitchItem | null>(null);
  const [hoverPos, setHoverPos] = useState({ x: -999, y: -999 });

  // Join Modal state
  const [joinMatch, setJoinMatch] = useState<MatchItem | null>(null);
  const [selectedJoinRole, setSelectedJoinRole] = useState<'gk' | 'def' | 'fwd'>('gk');
  const [joinName, setJoinName] = useState('');
  const [joinPhone, setJoinPhone] = useState('');
  const [joinProfileLoading, setJoinProfileLoading] = useState(false);
  const [joinState, setJoinState] = useState<'idle' | 'loading' | 'success'>('idle');
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);
  const [joinedRequests, setJoinedRequests] = useState<JoinedMatchRequest[]>([]);
  const [pinnedJoinedRequestId, setPinnedJoinedRequestId] = useState<string | null>(null);
  const [leavingRequestId, setLeavingRequestId] = useState<string | null>(null);
  const [leaveConfirmRequest, setLeaveConfirmRequest] = useState<JoinedMatchRequest | null>(null);
  const [leaveConfirmMessage, setLeaveConfirmMessage] = useState('');

  useEffect(() => {
    if (!usingSupabase) return;
    let active = true;
    const refreshMatches = async () => {
      try {
        const response = await fetch('/api/matches', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        if (!active || !Array.isArray(data.matches)) return;
        setMatches(data.matches.map((row: Record<string, unknown>): MatchItem => ({
          id: String(row.id),
          pitch_id: row.pitch_id ? String(row.pitch_id) : null,
          venue: String(row.venue),
          district: String(row.district),
          day: row.day_label === 'tomorrow' ? 'tomorrow' : 'today',
          match_date: row.match_date ? String(row.match_date) : undefined,
          time: String(row.start_time),
          format: (row.format as MatchFormat) || '6v6',
          required_skill_level: (row.required_skill_level as SkillLevel) || 'amateur',
          role: (row.needed_role as MatchItem['role']) || 'player',
          roles: Array.isArray(row.needed_roles) ? row.needed_roles as MatchItem['role'][] : undefined,
          roleCounts: row.needed_role_counts && typeof row.needed_role_counts === 'object' ? row.needed_role_counts as MatchItem['roleCounts'] : undefined,
          price: Number(row.price_per_player ?? 12),
          urgent: Boolean(row.is_urgent),
          filled: Number(row.filled_players ?? 0),
          max: Number(row.max_players ?? 12),
          amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
          host: String(row.organizer_name ?? 'Kapitan'),
          rating: String(row.organizer_rating ?? '5.0 ★'),
          organizer_id: row.organizer_id ? String(row.organizer_id) : null,
          is_own: row.is_own === true,
          status: (row.status as MatchItem['status']) || 'open',
        })));
      } catch { /* Keep the current cards if a background refresh fails. */ }
    };
    void refreshMatches();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refreshMatches();
    };
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [usingSupabase]);
  const [leaveFeedback, setLeaveFeedback] = useState<string | null>(null);
  const [organizerProfile, setOrganizerProfile] = useState<{ full_name: string; phone: string | null; skill_level: string; rating: number; user_rating: number | null } | null>(null);
  const [organizerRatings, setOrganizerRatings] = useState<Record<string, number>>({});
  const [organizerProfileId, setOrganizerProfileId] = useState<string | null>(null);
  const [organizerProfileLoading, setOrganizerProfileLoading] = useState(false);
  const [organizerRatingSaving, setOrganizerRatingSaving] = useState(false);
  const [organizerRatingMessage, setOrganizerRatingMessage] = useState<string | null>(null);
  const [organizerRatingDraft, setOrganizerRatingDraft] = useState<number | null>(null);
  const [organizerProfileOpen, setOrganizerProfileOpen] = useState(false);
  const [organizerPhoneCopied, setOrganizerPhoneCopied] = useState(false);

  // Create Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [isAppleMobile, setIsAppleMobile] = useState(false);
  const [createLimitMatch, setCreateLimitMatch] = useState<MatchItem | null>(null);
  const [createVenue, setCreateVenue] = useState('');
  const [createDistrict, setCreateDistrict] = useState(BAKU_DISTRICTS[0]);
  const [createFormat, setCreateFormat] = useState<MatchFormat>('6v6');
  const [createSkillLevel, setCreateSkillLevel] = useState<SkillLevel>('amateur');
  const [createNeededCount, setCreateNeededCount] = useState('1');
  const [createRoleCounts, setCreateRoleCounts] = useState<Record<'gk' | 'def' | 'fwd' | 'player', number>>({ gk: 1, def: 0, fwd: 0, player: 0 });
  const createRoles = (['gk', 'def', 'fwd'] as const).filter((role) => createRoleCounts[role] > 0);
  const createRole = createRoles[0] ?? 'gk';
  const [createTime, setCreateTime] = useState(() => getBakuTimeAfter(15));
  const [createDate, setCreateDate] = useState(() => getBakuDate());
  const [createPrice, setCreatePrice] = useState('12');
  const [createState, setCreateState] = useState<'idle' | 'loading' | 'success'>('idle');
  const [deleteMatchLoading, setDeleteMatchLoading] = useState(false);
  const [deleteMatchConfirmOpen, setDeleteMatchConfirmOpen] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<string | null>(null);

  useEffect(() => {
    const isIPhoneOrIPad = /iPhone|iPad|iPod/i.test(window.navigator.userAgent)
      || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    setIsAppleMobile(isIPhoneOrIPad);
  }, []);

  const formatGroupRef = useRef<HTMLDivElement | null>(null);
  const formatThumbRef = useRef<HTMLDivElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  // Move spring pill indicator on format toggle
  useEffect(() => {
    const updateThumb = () => {
      const group = formatGroupRef.current;
      const thumb = formatThumbRef.current;
      if (!group || !thumb) return;
      const active = group.querySelector(`[data-format="${activeFormat}"]`) as HTMLButtonElement | null;
      if (!active) return;
      thumb.style.width = `${active.offsetWidth}px`;
      thumb.style.transform = `translateX(${active.offsetLeft - 3}px)`;
    };
    const raf = requestAnimationFrame(updateThumb);
    window.addEventListener('resize', updateThumb);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateThumb);
    };
  }, [activeFormat, lang]);

  // GSAP ScrollReveal & Magic UI Number Ticker
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-stagger', {
          y: 22,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((sec) => {
          gsap.from(sec, {
            y: 24,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sec,
              start: 'top 86%',
              once: true,
            },
          });
        });

        gsap.from('.how-step', {
          y: 20,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#beledci',
            start: 'top 80%',
            once: true,
          },
        });
      });
    }, pageRef);

    // Number Ticker
    const counters = document.querySelectorAll<HTMLElement>('.kpi-counter');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const target = Number(el.dataset.target || 0);
          const start = performance.now();
          const dur = 1100;
          function tick(now: number) {
            const p = Math.min((now - start) / dur, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US');
            if (p < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
          obs.unobserve(el);
        });
      },
      { threshold: 0.25 }
    );
    counters.forEach((c) => obs.observe(c));

    return () => {
      ctx.revert();
      obs.disconnect();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setJoinedRequests([]);
      return () => { active = false; };
    }
    fetch('/api/match-requests', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load your match requests.');
        return data.requests as JoinedMatchRequest[];
      })
      .then((requests) => { if (active) setJoinedRequests(requests); })
      .catch(() => { if (active) setJoinedRequests([]); });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const filteredMatches = matches.filter((m) => {
    const matchDate = m.match_date || getBakuDate(m.day === 'tomorrow' ? 1 : 0);
    const matchTime = m.time.slice(0, 5);
    const kickoff = new Date(`${matchDate}T${matchTime}:00+04:00`).getTime();
    if (Number.isFinite(kickoff) && kickoff <= currentTime) return false;
    const okFormat = activeFormat === 'all' || m.format === activeFormat;
    const okUrgent = !urgentOnly || m.urgent;
    const okMine = !myGamesOnly || (!!user && m.organizer_id === user.id);
    return okFormat && okUrgent && okMine;
  });

  const openEditMatch = (match: MatchItem) => {
    setEditingMatch(match);
    setCreateVenue(match.venue);
    setCreateDistrict(match.district);
    setCreateFormat(match.format);
    setCreateSkillLevel(match.required_skill_level ?? 'amateur');
    setCreateNeededCount(String(Math.max(1, match.max - match.filled)));
    const roleCounts = { gk: 0, def: 0, fwd: 0, player: 0, ...(match.roleCounts ?? {}) };
    if (!Object.values(roleCounts).some((count) => count > 0)) roleCounts[match.role] = Math.max(1, match.max - match.filled);
    setCreateRoleCounts(roleCounts);
    setCreateDate(match.match_date || getBakuDate());
    setCreateTime(match.time.slice(0, 5));
    setCreatePrice(String(match.price));
    setCreateFeedback(null);
    setCreateState('idle');
    setCreateOpen(true);
  };

  const requestCreateMatch = () => {
    const activeMatch = user
      ? matches.find((match) => match.organizer_id === user.id && (match.status === 'open' || match.status === 'full'))
      : undefined;
    if (activeMatch) {
      setCreateLimitMatch(activeMatch);
      return;
    }
    setCreateSkillLevel('amateur');
    setCreateFeedback(null);
    setCreateState('idle');
    setCreateOpen(true);
  };

  const openJoinModal = async (m: MatchItem) => {
    setJoinMatch(m);
    setSelectedJoinRole(m.role === 'player' ? 'fwd' : m.role);
    setJoinFeedback(null);
    setJoinState('idle');
    const metadataName = user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '';
    setJoinName(typeof metadataName === 'string' ? metadataName : '');
    const metadataPhone = user?.user_metadata?.phone;
    setJoinPhone(typeof metadataPhone === 'string' ? metadataPhone : '');
    if (user) {
      setJoinProfileLoading(true);
      try {
        const response = await fetch('/api/profile');
        const data = await response.json();
        if (response.ok && data.profile) {
          setJoinName(data.profile.full_name || (typeof metadataName === 'string' ? metadataName : ''));
          setJoinPhone(data.profile.phone || (typeof metadataPhone === 'string' ? metadataPhone : ''));
        }
      } catch {
        setJoinFeedback(t.state_error);
      } finally {
        setJoinProfileLoading(false);
      }
    }
  };

  const openOrganizerProfile = async (match: Pick<MatchItem, 'organizer_id'>) => {
    if (!match.organizer_id) return;
    setOrganizerProfileOpen(true);
    setOrganizerProfileId(match.organizer_id);
    setOrganizerProfile(null);
    setOrganizerPhoneCopied(false);
    setOrganizerRatingMessage(null);
    setOrganizerRatingDraft(null);
    setOrganizerProfileLoading(true);
    try {
      const response = await fetch(`/api/profiles/${match.organizer_id}`);
      const data = await response.json();
      if (response.ok) {
        setOrganizerProfile(data.profile);
        setOrganizerRatings((current) => ({ ...current, [match.organizer_id!]: Number(data.profile.rating ?? 5) }));
        setOrganizerRatingDraft(data.profile.user_rating);
      }
    } catch {
      setOrganizerProfile(null);
    } finally {
      setOrganizerProfileLoading(false);
    }
  };

  const copyOrganizerPhone = async () => {
    const phone = organizerProfile?.phone;
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
    } catch {
      const input = document.createElement('textarea');
      input.value = phone;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand('copy');
      input.remove();
      if (!copied) return;
    }
    setOrganizerPhoneCopied(true);
    window.setTimeout(() => setOrganizerPhoneCopied(false), 1600);
  };

  const submitOrganizerRating = async (rating: number) => {
    if (!organizerProfileId) return;
    setOrganizerRatingSaving(true);
    try {
      const response = await fetch(`/api/profiles/${organizerProfileId}/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating }),
      });
      const data = await response.json();
      if (response.ok) {
        const nextRating = Number(data.rating);
        setOrganizerProfile((profile) => profile ? { ...profile, rating: nextRating, user_rating: rating } : profile);
        setOrganizerRatings((current) => ({ ...current, [organizerProfileId]: nextRating }));
        setMatches((current) => current.map((match) => match.organizer_id === organizerProfileId ? { ...match, rating: `${nextRating.toFixed(1)} ★` } : match));
        setJoinedRequests((current) => current.map((request) => request.matches?.organizer_id === organizerProfileId
          ? { ...request, matches: { ...request.matches, organizer_rating: `${nextRating.toFixed(1)} ★` } }
          : request));
        setOrganizerRatingDraft(rating);
        setOrganizerRatingMessage(lang === 'en' ? 'Your rating was saved.' : lang === 'ru' ? 'Ваша оценка сохранена.' : 'Reytinqiniz yadda saxlanıldı.');
      } else {
        setOrganizerRatingMessage(data.error || t.state_error);
      }
    } catch {
      setOrganizerRatingMessage(t.state_error);
    } finally {
      setOrganizerRatingSaving(false);
    }
  };

  const handleDeleteMatch = async () => {
    if (!editingMatch) return;
    setDeleteMatchLoading(true);
    setCreateFeedback(null);
    try {
      if (usingSupabase && !editingMatch.id.startsWith('local-')) {
        const response = await fetch(`/api/matches/${editingMatch.id}`, { method: 'DELETE' });
        const data = await response.json();
        if (!response.ok) {
          setCreateFeedback(data.error || t.state_error);
          return;
        }
      }
      setMatches((current) => current.filter((match) => match.id !== editingMatch.id));
      setEditingMatch(null);
      setDeleteMatchConfirmOpen(false);
      setCreateOpen(false);
      setCreateState('idle');
    } catch {
      setCreateFeedback(t.state_error);
    } finally {
      setDeleteMatchLoading(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinMatch) return;

    if (!joinName.trim() || joinPhone.trim().length < 7) {
      setJoinFeedback(t.state_error);
      return;
    }

    setJoinFeedback(null);
    setJoinState('loading');

    if (usingSupabase) {
      try {
        const res = await fetch('/api/match-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            match_id: joinMatch.id,
            player_name: joinName.trim(),
            player_phone: joinPhone.trim(),
            role: selectedJoinRole,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setJoinState('idle');
          setJoinFeedback(data.error || t.state_error);
          return;
        }
        setJoinState('success');
        const requestsResponse = await fetch('/api/match-requests', { cache: 'no-store' });
        if (requestsResponse.ok) {
          const requestsData = await requestsResponse.json();
          setJoinedRequests(requestsData.requests as JoinedMatchRequest[]);
        }
        setTimeout(() => {
          setJoinName('');
          setJoinPhone('');
          setJoinMatch(null);
          setJoinState('idle');
        }, 900);
        return;
      } catch {
        setJoinState('idle');
        setJoinFeedback('Network error. Please try again.');
        return;
      }
    }

    // Fallback demo behavior when Supabase env vars are not yet configured locally
    setTimeout(() => {
      setMatches((prev) =>
        prev.map((m) =>
          m.id === joinMatch.id && m.filled < m.max ? { ...m, filled: m.filled + 1 } : m
        )
      );
      setJoinState('success');
      setTimeout(() => {
        setJoinName('');
        setJoinPhone('');
        setJoinMatch(null);
        setJoinState('idle');
      }, 850);
    }, 600);
  };

  const handleLeaveJoinedMatch = async (request: JoinedMatchRequest) => {
    const match = request.matches;
    if (!match || leavingRequestId) return;
    const kickoff = new Date(`${match.match_date}T${match.start_time.slice(0, 5)}:00+04:00`).getTime();
    const minutesRemaining = Math.floor((kickoff - Date.now()) / 60_000);
    const penaltyWarning = request.status === 'accepted' && minutesRemaining >= 0 && minutesRemaining <= 15;
    const prompt = penaltyWarning
      ? (lang === 'en'
        ? 'The match starts within 15 minutes. Leaving now will lower your profile rating by 1 star. Continue?'
        : lang === 'ru'
          ? 'Матч начнётся через 15 минут или раньше. Если вы выйдете сейчас, рейтинг профиля снизится на 1 звезду. Продолжить?'
          : 'Oyun 15 dəqiqə və ya daha az vaxta başlayır. İndi çıxsanız, profil reytinqiniz 1 ulduz azalacaq. Davam edilsin?')
      : (lang === 'en' ? 'Leave this match roster?' : lang === 'ru' ? 'Покинуть состав этой игры?' : 'Bu oyunun heyətindən çıxmaq istəyirsiniz?');
    if (leaveConfirmRequest?.id !== request.id) {
      setLeaveConfirmRequest(request);
      setLeaveConfirmMessage(prompt);
      return;
    }

    setLeavingRequestId(request.id);
    setLeaveFeedback(null);
    try {
      const response = await fetch(`/api/match-requests/${request.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.state_error);
      setJoinedRequests((current) => current.filter((item) => item.id !== request.id));
      setLeaveConfirmRequest(null);
      setLeaveFeedback(data.penaltyApplied
        ? (lang === 'en'
          ? 'You left the roster. Your profile rating was reduced by 1 star because the match starts within 15 minutes.'
          : lang === 'ru'
            ? 'Вы вышли из состава. Рейтинг профиля снижен на 1 звезду, так как матч начнётся через 15 минут или раньше.'
            : 'Kadrodan çıxdınız. Oyun 15 dəqiqə və ya daha az vaxta başladığı üçün profil reytinqiniz 1 ulduz azaldıldı.')
        : (lang === 'en' ? 'You left the match roster.' : lang === 'ru' ? 'Вы вышли из состава игры.' : 'Oyunun heyətindən çıxdınız.'));
    } catch (error) {
      setLeaveFeedback(error instanceof Error ? error.message : t.state_error);
    } finally {
      setLeavingRequestId(null);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createVenue.trim() || !createTime.trim()) {
      setCreateFeedback(t.state_error);
      return;
    }
    const allocatedCount = Object.values(createRoleCounts).reduce((sum, count) => sum + count, 0);
    if (Number(createNeededCount) < 1 || allocatedCount < 1) {
      setCreateFeedback(lang === 'en'
        ? 'Enter at least 1 player to find.'
        : lang === 'ru'
          ? 'Укажите хотя бы 1 нужного игрока.'
          : 'Oyun yaratmaq üçün ən azı 1 oyunçu sayı daxil edin.');
      return;
    }
    if (allocatedCount !== Number(createNeededCount)) {
      setCreateFeedback(lang === 'en'
        ? 'The position counts must add up to the total players needed.'
        : lang === 'ru'
          ? 'Сумма игроков по позициям должна совпадать с общим количеством.'
          : 'Mövqələr üzrə oyunçu sayı ümumi sayla eyni olmalıdır.');
      return;
    }

    const [hours, minutes] = createTime.split(':').map(Number);
    const selectedMinutes = hours * 60 + minutes;
    const [minHours, minMinute] = getBakuTimeAfter(15).split(':').map(Number);
    const minMinutes = minHours * 60 + minMinute;
    if (createDate === getBakuDate() && selectedMinutes < minMinutes) {
      setCreateFeedback(lang === 'en' ? 'Choose a time at least 15 minutes from now.' : lang === 'ru' ? 'Выберите время минимум через 15 минут.' : 'Oyun vaxtı indiki vaxtdan ən azı 15 dəqiqə sonra olmalıdır.');
      return;
    }

    setCreateFeedback(null);
    setCreateState('loading');

    const payload = {
      venue: createVenue.trim(),
      district: createDistrict.trim() || 'Bakı',
      format: createFormat,
      required_skill_level: createSkillLevel,
      role: createRole,
      role_counts: createRoleCounts,
      needed_count: Number(createNeededCount),
      match_date: createDate,
      time: createTime.trim(),
      price: Number(createPrice) || 12,
    };

    if (usingSupabase) {
      try {
        const res = await fetch(editingMatch ? `/api/matches/${editingMatch.id}` : '/api/matches', {
          method: editingMatch ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          setCreateState('idle');
          setCreateFeedback(data.error || t.state_error);
          return;
        }
        const created: MatchItem = data.match;
        setMatches((prev) => editingMatch ? prev.map((match) => match.id === created.id ? created : match) : [created, ...prev]);
        setEditingMatch(null);
        setPinnedMatchId(created.id);
        setCreateState('success');
        setTimeout(() => {
          setCreateVenue('');
    setCreateDistrict(BAKU_DISTRICTS[0]);
          setCreateOpen(false);
          setCreateState('idle');
          document.getElementById('oyunlar')?.scrollIntoView({ behavior: 'smooth' });
        }, 850);
        return;
      } catch {
        setCreateState('idle');
        setCreateFeedback('Şəbəkə xətası baş verdi. Yenidən cəhd edin.');
        return;
      }
    }

    // Fallback demo insert when Supabase env vars aren't configured yet
    setTimeout(() => {
      const max = createFormat === '5v5' ? 10 : createFormat === '7v7' ? 14 : 12;
      const newMatch: MatchItem = {
        id: `local-${Date.now()}`,
        venue: payload.venue,
        district: payload.district,
        day: createDate === getBakuDate() ? 'today' : 'tomorrow',
        match_date: createDate,
        time: payload.time,
        format: createFormat,
        required_skill_level: createSkillLevel,
        role: createRole,
        roles: createRoles,
        roleCounts: createRoleCounts,
        price: payload.price,
        urgent: createDate === getBakuDate(),
        filled: max - Number(createNeededCount),
        max,
        amenities: ['4G Süni Ot', 'LED'],
        host: 'Sən',
        rating: '5.0 ★',
        status: 'open',
      };
      setMatches((prev) => [newMatch, ...prev]);
      setPinnedMatchId(newMatch.id);
      setCreateState('success');
      setTimeout(() => {
        setCreateVenue('');
          setCreateDistrict(BAKU_DISTRICTS[0]);
        setCreateOpen(false);
        setCreateState('idle');
        document.getElementById('oyunlar')?.scrollIntoView({ behavior: 'smooth' });
      }, 850);
    }, 600);
  };

  return (
    <div ref={pageRef}>
      <Navbar onOpenCreate={requestCreateMatch} />
      {authError && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div role="alert" className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            {lang === 'en'
              ? `Google sign-in failed${authErrorCode ? ` (${authErrorCode})` : ''}. Check the Supabase Google provider and OAuth callback settings, then try again.`
              : lang === 'ru'
                ? `Не удалось войти через Google${authErrorCode ? ` (${authErrorCode})` : ''}. Проверьте провайдера Google и callback URL в Supabase.`
                : `Google ilə giriş alınmadı${authErrorCode ? ` (${authErrorCode})` : ''}. Supabase-də Google provider və OAuth callback parametrlərini yoxlayın.`}
            <Link href="/login" className="ml-2 font-bold underline underline-offset-2">{lang === 'en' ? 'Try again' : lang === 'ru' ? 'Повторить' : 'Yenidən cəhd et'}</Link>
          </div>
        </div>
      )}

      {/* Floating Cursor-Following Pitch Preview Card (Hover Image Reveal) */}
      <div
        id="pitchHoverCard"
        className={`surface-card overflow-hidden rounded-2xl p-3.5 ${hoveredPitch ? 'is-visible' : ''}`}
        style={{
          transform: hoveredPitch
            ? `translate3d(${hoverPos.x}px, ${hoverPos.y}px, 0) scale(1)`
            : 'translate3d(-999px, -999px, 0) scale(0.95)',
        }}
      >
        {hoveredPitch && (
          <div id="pitchHoverInner">
            <svg
              viewBox="0 0 260 120"
              className="w-full rounded-xl"
              style={{ background: 'linear-gradient(135deg, #065f46 0%, #022c22 100%)' }}
            >
              <rect x="10" y="10" width="240" height="100" rx="6" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
              <line x1="130" y1="10" x2="130" y2="110" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
              <circle cx="130" cy="60" r="18" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
              <rect x="10" y="34" width="26" height="52" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
              <rect x="224" y="34" width="26" height="52" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
              <circle cx="84" cy="42" r="3.5" fill="#34D399" />
              <circle cx="174" cy="74" r="3.5" fill="#34D399" />
              <path d="M84 42 Q130 20 174 74" fill="none" stroke="#34D399" strokeWidth="1.5" strokeDasharray="3 3" />
            </svg>
            <div className="mt-3 flex items-center justify-between">
              <span className="t-ink text-sm font-bold">{hoveredPitch.name}</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-500">
                {hoveredPitch.turf}
              </span>
            </div>
            <div className="t-muted mt-1 flex items-center justify-between text-xs">
              <span>{hoveredPitch.lighting}</span>
              <span className="font-semibold text-emerald-500">
                {hoveredPitch.slots} {t.slots_avail}
              </span>
            </div>
          </div>
        )}
      </div>

      <main>
        {/* =========================================================
            RICH ANIMATED FOOTBALL HERO SECTION
        ========================================================== */}
        <section className="hero-atmosphere t-border relative flex min-h-[82vh] items-center overflow-hidden border-b md:min-h-[90vh]">
          <HeroCanvas />
          <div className="hero-canvas-mask pointer-events-none absolute inset-0" aria-hidden="true" />

          {/* Subtle Floating Live Match Pills on Outer Flanks (Desktop Only) */}
          <div className="float-pill-1 surface-card pointer-events-none absolute left-6 top-24 z-10 hidden items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-semibold xl:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="t-ink">{t.pill_left}</span>
          </div>
          <div className="float-pill-2 surface-card pointer-events-none absolute bottom-24 right-8 z-10 hidden items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-semibold xl:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="t-ink">{t.pill_right}</span>
          </div>

          <div className="relative z-10 mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 md:py-28">
            <div className="hero-stagger surface-card inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold sm:text-sm">
              <span className="relative flex h-2 w-2">
                <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="t-ink">{t.hero_eyebrow}</span>
            </div>

            <h1 className="hero-stagger t-ink mt-7 text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-6xl md:text-[4.35rem]">
              <span>{t.hero_title_1}</span>
              <span className="mt-1 block">
                <span className="editorial-serif liquid-glass-wrap text-[1.12em]">
                  <span className="liquid-glass-base">{t.hero_title_2}</span>
                  <span className="liquid-glass-sheen" aria-hidden="true">
                    {t.hero_title_2}
                  </span>
                </span>
              </span>
            </h1>

            <p className="hero-stagger t-muted mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg">
              {t.hero_subtitle}
            </p>

            <div className="hero-stagger mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href="#oyunlar"
                className="btn-fill btn-fill-emerald inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-semibold shadow-sm sm:text-base"
              >
                <span>{t.cta_find}</span>
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </a>

              <button
                id="heroCreateBtn"
                type="button"
                onClick={requestCreateMatch}
                className="surface-card t-ink inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition hover:border-emerald-500/50 hover:text-emerald-500 sm:text-base"
              >
                <svg className="h-4 w-4 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                <span>{t.cta_create_match}</span>
              </button>
            </div>
          </div>
        </section>

        {/* =========================================================
            LIVE METRICS (MAGIC UI NUMBER TICKER — 4 CARDS)
        ========================================================== */}
        <section id="metrikler" className="reveal-section mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
            <div className="surface-card rounded-3xl p-6">
              <div className="t-muted text-xs font-semibold uppercase tracking-[0.15em]">{t.metric_players}</div>
              <div className="t-ink mt-2.5 flex items-baseline gap-0.5 text-4xl font-extrabold tracking-tight">
                <span className="kpi-counter tabular-nums" data-target={metrics.activePlayers}>
                  {metrics.activePlayers.toLocaleString('en-US')}
                </span>
                <span className="text-emerald-500">+</span>
              </div>
              <p className="t-muted mt-1.5 text-xs">{t.metric_players_desc}</p>
            </div>

            <div className="surface-card rounded-3xl p-6">
              <div className="t-muted text-xs font-semibold uppercase tracking-[0.15em]">{t.metric_filled}</div>
              <div className="t-ink mt-2.5 flex items-baseline gap-1 text-4xl font-extrabold tracking-tight">
                <span className="kpi-counter tabular-nums" data-target={metrics.filledToday}>
                  {metrics.filledToday}
                </span>
              </div>
              <p className="t-muted mt-1.5 text-xs">{t.metric_filled_desc}</p>
            </div>

            <div className="surface-card rounded-3xl p-6">
              <div className="t-muted text-xs font-semibold uppercase tracking-[0.15em]">{t.metric_time}</div>
              <div className="t-ink mt-2.5 flex items-baseline gap-1.5 text-4xl font-extrabold tracking-tight">
                <span className="kpi-counter tabular-nums" data-target={metrics.avgFillMinutes}>
                  {metrics.avgFillMinutes}
                </span>
                <span className="editorial-serif t-emerald text-3xl">{t.unit_min}</span>
              </div>
              <p className="t-muted mt-1.5 text-xs">{t.metric_time_desc}</p>
            </div>

            <div className="surface-card rounded-3xl p-6">
              <div className="t-muted text-xs font-semibold uppercase tracking-[0.15em]">{t.metric_show}</div>
              <div className="t-ink mt-2.5 flex items-baseline gap-0.5 text-4xl font-extrabold tracking-tight">
                <span className="kpi-counter tabular-nums" data-target={metrics.showUpRate}>
                  {metrics.showUpRate}
                </span>
                <span className="text-emerald-500">%</span>
              </div>
              <p className="t-muted mt-1.5 text-xs">{t.metric_show_desc}</p>
            </div>
          </div>
        </section>

        {/* =========================================================
            BAKIDA AÇIQ OYUNLAR (HOVER-TO-EXPAND + SPOTLIGHT + SPRING TOGGLES)
        ========================================================== */}
        {user && joinedRequests.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8" aria-labelledby="joined-roster-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">
                  {lang === 'en' ? 'Your requests' : lang === 'ru' ? 'Ваши заявки' : 'Sorğularım'}
                </span>
                <h2 id="joined-roster-title" className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  <span>{lang === 'en' ? 'My joined' : lang === 'ru' ? 'Мои заявки на' : 'Qoşulduğum'}</span>{' '}
                  <span className="editorial-serif t-emerald text-[1.12em]">
                    {lang === 'en' ? 'roster' : lang === 'ru' ? 'участие' : 'kadro'}
                  </span>
                </h2>
              </div>
              <Link href="/profile" className="text-xs font-semibold text-emerald-600 underline underline-offset-2">
                {lang === 'en' ? 'View all in profile' : lang === 'ru' ? 'Все заявки в профиле' : 'Profilimdə hamısına bax'}
              </Link>
            </div>
            {leaveFeedback && (
              <p className="mb-3 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700" role="status">
                {leaveFeedback}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {joinedRequests.filter((request) => request.matches).map((request) => {
                const match = request.matches!;
                const kickoff = new Date(`${match.match_date}T${match.start_time.slice(0, 5)}:00+04:00`).getTime();
                const minutesRemaining = Math.floor((kickoff - Date.now()) / 60_000);
                const penaltyWarning = request.status === 'accepted' && minutesRemaining >= 0 && minutesRemaining <= 15;
                const fillPercent = match.max_players > 0 ? Math.round((match.filled_players / match.max_players) * 100) : 0;
                const isPinned = pinnedJoinedRequestId === request.id;
                return (
                  <article
                    key={request.id}
                    className={`match-card surface-card rounded-3xl p-5 sm:p-6 ${isPinned ? 'is-pinned' : ''}`}
                    onMouseMove={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect();
                      event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
                      event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
                    }}
                    onClick={() => setPinnedJoinedRequestId((current) => current === request.id ? null : request.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {match.is_urgent && <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">{t.urgent_tag}</span>}
                          <span className="t-muted text-xs font-medium">{match.district}</span>
                        </div>
                        <h3 className="t-ink mt-1.5 truncate text-lg font-bold">{match.venue}</h3>
                      </div>
                      <span className="t-bg-soft t-border t-ink tabular-nums shrink-0 rounded-xl border px-2.5 py-1 text-xs font-bold">{match.format}</span>
                    </div>
                    <div className="mt-4 flex flex-col items-start gap-2 text-xs">
                      <span className="t-bg-soft t-muted tabular-nums rounded-lg px-2.5 py-1 font-medium">{formatMatchDate(match.match_date, lang)} · {match.start_time.slice(0, 5)}</span>
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-500">{roleLabel(lang, request.role)}{match.needed_role_counts?.[request.role] ? ` (${match.needed_role_counts[request.role]})` : ''}</span>
                      <span className="t-bg-soft t-muted rounded-lg px-2.5 py-1 font-medium">{lang === 'en' ? 'Level' : lang === 'ru' ? 'Уровень' : 'Səviyyə'} · {skillLevelLabel(lang, match.required_skill_level ?? 'amateur')}</span>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${request.status === 'accepted' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-700'}`}>
                        {request.status === 'accepted'
                          ? (lang === 'en' ? 'Accepted' : lang === 'ru' ? 'Принята' : 'Qəbul edildi')
                          : (lang === 'en' ? 'Pending' : lang === 'ru' ? 'Ожидает' : 'Gözləmədə')}
                      </span>
                      <span className="t-ink tabular-nums font-bold">{match.price_per_player} AZN / {lang === 'en' ? 'player' : lang === 'ru' ? 'игрок' : 'nəfər'}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                        <span>{t.details_btn}</span>
                        <svg className="chevron-icon h-3.5 w-3.5 transition-transform duration-300" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="m5.25 8.25 6.75 6.75 6.75-6.75" /></svg>
                      </span>
                    </div>
                    <div className="expand-panel">
                      <div className="expand-inner">
                        <div className="t-border mt-4 space-y-3 border-t pt-4 text-xs">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="t-muted tabular-nums font-medium">{match.filled_players}/{match.max_players} {lang === 'en' ? 'players ready' : lang === 'ru' ? 'игроков готово' : 'oyunçu hazırdır'}</span>
                              <span className="tabular-nums font-bold text-emerald-500">{fillPercent}%</span>
                            </div>
                            <div className="t-bg-soft mt-1.5 h-2 w-full overflow-hidden rounded-full"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${fillPercent}%` }} /></div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(match.amenities ?? []).map((amenity) => <span key={amenity} className="t-bg-soft t-border t-muted rounded-lg border px-2 py-0.5 text-[11px] font-medium">{amenity}</span>)}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="t-muted">
                              {t.org_lbl}:{' '}
                              {match.organizer_id ? (
                                <button type="button" onClick={(event) => { event.stopPropagation(); void openOrganizerProfile({ organizer_id: match.organizer_id }); }} className="t-ink font-bold underline decoration-emerald-500/50 underline-offset-2">
                                  {match.organizer_name || (lang === 'en' ? 'Organizer' : lang === 'ru' ? 'Организатор' : 'Təşkilatçı')}
                                </button>
                              ) : <strong className="t-ink">{match.organizer_name || (lang === 'en' ? 'Organizer' : lang === 'ru' ? 'Организатор' : 'Təşkilatçı')}</strong>}
                            </span>
                            <span className="font-bold text-amber-500">
                              {organizerRatings[match.organizer_id ?? '']?.toFixed(1) ?? match.organizer_rating?.replace(/[^0-9.]/g, '') ?? '5.0'} ★
                            </span>
                          </div>
                    {penaltyWarning && (
                      <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700" role="note">
                        {lang === 'en'
                          ? 'Leaving now will reduce your profile rating by 1 star.'
                          : lang === 'ru'
                            ? 'При выходе сейчас рейтинг профиля снизится на 1 звезду.'
                            : 'İndi çıxsanız, profil reytinqiniz 1 ulduz azalacaq.'}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={leavingRequestId === request.id}
                      onClick={(event) => { event.stopPropagation(); void handleLeaveJoinedMatch(request); }}
                      className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-rose-500/25 px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-60"
                    >
                      {leavingRequestId === request.id
                        ? (lang === 'en' ? 'Leaving…' : lang === 'ru' ? 'Выход…' : 'Çıxılır…')
                        : (lang === 'en' ? 'Leave roster' : lang === 'ru' ? 'Покинуть состав' : 'Kadrodan çıx')}
                    </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section id="oyunlar" className="reveal-section mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">{t.matches_kicker}</span>
              <h2 className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                <span>{t.matches_title_1}</span>{' '}
                <span className="editorial-serif t-emerald text-[1.12em]">{t.matches_title_2}</span>
              </h2>
              <p className="t-muted mt-2 max-w-xl text-sm sm:text-base">{t.matches_subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <div ref={formatGroupRef} id="formatToggle" className="spring-pill-group" role="tablist" aria-label="Format filtri">
                <div ref={formatThumbRef} className="spring-pill-thumb" />
                {(['all', '5v5', '6v6', '7v7'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    data-format={fmt}
                    onClick={() => setActiveFormat(fmt)}
                    className={`relative z-10 rounded-full px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${
                      activeFormat === fmt ? 't-ink' : 't-muted'
                    }`}
                  >
                    {fmt === 'all' ? t.fmt_all : fmt}
                  </button>
                ))}
              </div>

              <label className="surface-card inline-flex cursor-pointer items-center gap-2.5 rounded-full px-3.5 py-1.5">
                <button
                  id="urgentSwitch"
                  type="button"
                  role="switch"
                  aria-checked={urgentOnly}
                  onClick={() => setUrgentOnly((v) => !v)}
                  className="spring-switch"
                  aria-label={t.urgent_only}
                >
                  <span className="spring-switch-knob" />
                </button>
                <span className="t-ink text-xs font-semibold sm:text-sm">{t.urgent_only}</span>
              </label>
              {user && <button type="button" onClick={() => setMyGamesOnly((value) => !value)} aria-pressed={myGamesOnly}
                className={`surface-card rounded-full px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${myGamesOnly ? 'text-emerald-500' : 't-ink'}`}>
                {lang === 'en' ? 'My game' : lang === 'ru' ? 'Моя игра' : 'Mənim oyunum'}
              </button>}
            </div>
          </div>

          {/* 6 Hover-to-Expand Match Cards Grid */}
          <div id="matchesGrid" className="mt-9 grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredMatches.length === 0 ? (
              <div className="surface-card col-span-full rounded-3xl p-10 text-center">
                <p className="t-muted text-sm font-medium">{t.empty_matches}</p>
              </div>
            ) : (
              filteredMatches.map((m) => {
                const isPinned = pinnedMatchId === m.id;
                const isOwnMatch = m.is_own ?? (!!m.organizer_id && m.organizer_id === user?.id);
                const blockedByRoster = !!user && joinedRequests.length > 0 && !isOwnMatch;
                const openSlots = Math.max(0, m.max - m.filled);
                const isFull = openSlots === 0;
                const fillPct = Math.round((m.filled / m.max) * 100);

                return (
                  <article
                    key={m.id}
                    className={`match-card surface-card cursor-pointer rounded-3xl p-5 sm:p-6 ${isPinned ? 'is-pinned' : ''}`}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
                      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
                    }}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('.join-open-btn')) return;
                      setPinnedMatchId((prev) => (prev === m.id ? null : m.id));
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          {m.urgent && (
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
                              {t.urgent_tag}
                            </span>
                          )}
                          <span className="t-muted text-xs font-medium">{m.district}</span>
                        </div>
                        <h3 className="t-ink mt-1.5 text-lg font-bold">{m.venue}</h3>
                      </div>
                      <span className="t-bg-soft t-border t-ink tabular-nums rounded-xl border px-2.5 py-1 text-xs font-bold">
                        {m.format}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-col items-start gap-2 text-xs">
                      <span className="t-bg-soft t-muted tabular-nums rounded-lg px-2.5 py-1 font-medium">
                        {formatMatchDate(m.match_date, lang) || t[m.day]} · {m.time}
                      </span>
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-500">
                        {isFull ? t.roster_full : `${openSlots} · ${(m.roles?.length ? m.roles : [m.role]).map((role) => `${roleLabel(lang, role)}${m.roleCounts?.[role] ? ` (${m.roleCounts[role]})` : ''}`).join(', ')}`}
                      </span>
                      <span className="t-bg-soft t-muted rounded-lg px-2.5 py-1 font-medium">
                        {lang === 'en' ? 'Level' : lang === 'ru' ? 'Уровень' : 'Səviyyə'} · {skillLevelLabel(lang, m.required_skill_level ?? 'amateur')}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="t-ink tabular-nums font-bold">
                        {m.price} {t.price_unit}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                        <span>{t.details_btn}</span>
                        <svg className="chevron-icon h-3.5 w-3.5 transition-transform duration-300" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </span>
                    </div>

                    {/* Hover / Click Expanding Detail Panel */}
                    <div className="expand-panel">
                      <div className="expand-inner">
                        <div className="t-border mt-4 space-y-3.5 border-t pt-4 text-xs">
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="t-muted tabular-nums font-medium">
                                {m.filled}/{m.max} {t.ready_suffix}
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

                          <div className="flex flex-wrap gap-1.5">
                            {m.amenities.map((a) => (
                              <span key={a} className="t-bg-soft t-border t-muted rounded-lg border px-2 py-0.5 text-[11px] font-medium">
                                {a}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="t-muted">
                              {t.org_lbl}:{' '}
                              {m.organizer_id ? (
                                <button type="button" onClick={(event) => { event.stopPropagation(); void openOrganizerProfile(m); }} className="t-ink font-bold underline decoration-emerald-500/50 underline-offset-2">
                                  {m.host}
                                </button>
                              ) : <strong className="t-ink">{m.host}</strong>}
                            </span>
                            <span className="font-bold text-amber-500">{m.rating}</span>
                          </div>

                          <button
                            type="button"
                            disabled={!isOwnMatch && (isFull || blockedByRoster)}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isOwnMatch) openEditMatch(m);
                              else if (blockedByRoster) return;
                              else openJoinModal(m);
                            }}
                            className={`join-open-btn btn-fill btn-fill-emerald w-full rounded-full py-2.5 text-xs font-semibold disabled:pointer-events-none ${
                              !isOwnMatch && (isFull || blockedByRoster) ? 'cursor-not-allowed opacity-45 grayscale' : ''
                            }`}
                          >
                            {isOwnMatch ? (lang === 'en' ? 'Edit' : lang === 'ru' ? 'Редактировать' : 'Redaktə et') : blockedByRoster ? (lang === 'en' ? 'Leave current roster first' : lang === 'ru' ? 'Сначала выйдите из состава' : 'Əvvəlcə hazırkı heyətdən çıxın') : isFull ? t.roster_full : t.join_btn}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* =========================================================
            3-STEP HOW IT WORKS (BƏLƏDÇİ)
        ========================================================== */}
        <section id="beledci" className="reveal-section t-border border-y py-20" style={{ background: 'var(--bg-surface-soft)' }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">{t.how_kicker}</span>
              <h2 className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                <span>{t.how_title_1}</span>{' '}
                <span className="editorial-serif t-emerald text-[1.12em]">{t.how_title_2}</span>
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="how-step surface-card rounded-3xl p-7">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-sm font-bold text-emerald-500">
                  01
                </span>
                <h3 className="t-ink mt-5 text-lg font-bold">{t.step1_title}</h3>
                <p className="t-muted mt-2 text-sm leading-relaxed">{t.step1_desc}</p>
              </div>
              <div className="how-step surface-card rounded-3xl p-7">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-sm font-bold text-emerald-500">
                  02
                </span>
                <h3 className="t-ink mt-5 text-lg font-bold">{t.step2_title}</h3>
                <p className="t-muted mt-2 text-sm leading-relaxed">{t.step2_desc}</p>
              </div>
              <div className="how-step surface-card rounded-3xl p-7">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-sm font-bold text-emerald-500">
                  03
                </span>
                <h3 className="t-ink mt-5 text-lg font-bold">{t.step3_title}</h3>
                <p className="t-muted mt-2 text-sm leading-relaxed">{t.step3_desc}</p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            BAKU PITCHES DIRECTORY (HOVER IMAGE REVEAL)
        ========================================================== */}
        <section id="meydancalar" className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">{t.pitches_kicker}</span>
            <h2 className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              <span>{t.pitches_title_1}</span>{' '}
              <span className="editorial-serif t-emerald text-[1.12em]">{t.pitches_title_2}</span>
            </h2>
            <p className="t-muted mt-2 text-sm sm:text-base">{t.pitches_subtitle}</p>
          </div>

          <div id="pitchesList" className="surface-card mt-9 divide-y overflow-hidden rounded-3xl">
            {pitches.length === 0 ? (
              <div className="px-6 py-8 text-center">
                <p className="t-muted text-sm">{t.empty_pitches}</p>
              </div>
            ) : (
              pitches.map((p) => (
                <div
                  key={p.id}
                  className="pitch-row t-border flex flex-col justify-between gap-2 px-6 py-5 sm:flex-row sm:items-center"
                  onMouseEnter={() => {
                    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                      setHoveredPitch(p);
                    }
                  }}
                  onMouseMove={(e) => {
                    if (!hoveredPitch) return;
                    const x = Math.min(window.innerWidth - 332, e.clientX + 20);
                    const y = Math.min(window.innerHeight - 230, e.clientY - 40);
                    setHoverPos({ x, y });
                  }}
                  onMouseLeave={() => setHoveredPitch(null)}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="t-ink text-base font-bold sm:text-lg">{p.name}</h3>
                      <span className="t-bg-soft t-ink rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        ★ {p.rating}
                      </span>
                    </div>
                    <p className="t-muted mt-0.5 text-xs sm:text-sm">
                      {p.district} · {p.turf} · {p.lighting}
                    </p>
                  </div>
                  <div className="tabular-nums text-sm font-bold text-emerald-500 sm:text-base">
                    {p.price} {t.per_hour}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* =========================================================
            FAQ ACCORDION
        ========================================================== */}
        <section id="faq" className="reveal-section mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">{t.faq_kicker}</span>
            <h2 className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              <span>{t.faq_title_1}</span>{' '}
              <span className="editorial-serif t-emerald text-[1.12em]">{t.faq_title_2}</span>
            </h2>
          </div>

          <div id="faqList" className="mt-10 space-y-3">
            {t.faqs.map((item, idx) => (
              <div
                key={item.q}
                className={`accordion-item surface-card rounded-2xl ${openFaqIndex === idx ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex((prev) => (prev === idx ? -1 : idx))}
                  className="accordion-btn t-ink flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold sm:px-6 sm:text-base"
                >
                  <span>{item.q}</span>
                  <svg className="accordion-icon h-5 w-5 shrink-0 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </button>
                <div className="accordion-body">
                  <div className="accordion-inner">
                    <p className="t-muted px-5 pb-5 text-sm leading-relaxed sm:px-6">{item.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Minimalist Footer */}
      <footer className="t-border border-t" style={{ background: 'var(--bg-surface)' }}>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <img
              src="/icons/icon-emerald.png"
              alt=""
              width={28}
              height={28}
              aria-hidden="true"
              className="brand-icon h-7 w-7 shrink-0 object-contain"
            />
            <span className="t-ink text-sm">
              <span className="font-normal">Soccer</span>
              <span className="font-bold">Finder</span>
            </span>
          </div>
          <p className="t-muted text-xs">{t.footer_copy}</p>
        </div>
      </footer>

      {/* =========================================================
          MODAL 1: KADROYA QOŞUL (Join Match + State/Success)
      ========================================================== */}
      <div
        id="joinModal"
        className={`modal-overlay fixed inset-0 z-[75] items-center justify-center overflow-y-auto p-3 [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 ${
          joinMatch ? 'flex' : 'hidden'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div className="surface-card relative w-full max-w-md rounded-3xl p-6 sm:p-7">
          <button
            type="button"
            onClick={() => setJoinMatch(null)}
            className="t-muted absolute right-4 top-4 rounded-full p-2 transition hover:bg-emerald-500/10 hover:text-emerald-500"
            aria-label="Bağla"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <span className="inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
            {t.join_btn}
          </span>
          <h3 className="t-ink mt-3 text-xl font-bold">{joinMatch?.venue}</h3>
          <p className="t-muted mt-1 text-sm">
            {joinMatch
              ? `${joinMatch.district} · ${formatMatchDate(joinMatch.match_date, lang) || t[joinMatch.day]} ${joinMatch.time} · ${joinMatch.price} ${t.price_unit}`
              : ''}
          </p>
          {joinMatch?.organizer_id && (
            <button type="button" onClick={() => void openOrganizerProfile(joinMatch)} className="t-muted mt-2 text-left text-sm">
              {t.org_lbl}: <span className="t-ink font-semibold underline decoration-emerald-500/50 underline-offset-2">{joinMatch.host}</span>
            </button>
          )}

          <form onSubmit={handleJoinSubmit} className="mt-5 space-y-4">
            <div>
              <label className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {t.field_select_pos}
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['gk', 'def', 'fwd'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedJoinRole(r)}
                    className={`role-card t-bg-soft t-border t-ink rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                      selectedJoinRole === r
                        ? 'glow-border-active !bg-emerald-500/15 !text-emerald-500'
                        : ''
                    }`}
                  >
                    {roleLabel(lang, r)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="joinName" className="t-muted block text-xs font-semibold">
                {t.field_name}
              </label>
              <input
                id="joinName"
                type="text"
                value={joinName}
                disabled
                className="t-bg-soft t-border t-ink mt-1 w-full rounded-xl border px-3 py-2 text-sm disabled:cursor-default disabled:opacity-100"
                placeholder="Elvin Məmmədov"
              />
            </div>

            <div>
              <label htmlFor="joinPhone" className="t-muted block text-xs font-semibold">
                {t.field_phone}
              </label>
              <input
                id="joinPhone"
                type="tel"
                value={joinPhone}
                disabled
                className="t-bg-soft t-border t-ink tabular-nums mt-1 w-full rounded-xl border px-3 py-2 text-sm disabled:cursor-default disabled:opacity-100"
                placeholder="+994 50 123 45 67"
              />
            </div>
            {user && <Link href="/profile" className="-mt-2 inline-block text-xs font-semibold text-emerald-600 underline underline-offset-2">
              {lang === 'en' ? 'Change these details in your profile' : lang === 'ru' ? 'Измените данные в профиле' : 'Bu məlumatları profilinizdən dəyişə bilərsiniz'}
            </Link>}

            {joinFeedback && (
              <div className="rounded-xl bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-500">
                {joinFeedback}
                {usingSupabase && !user && (
                  <Link href="/login" className="ml-2 underline">
                    Giriş et →
                  </Link>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setJoinMatch(null)}
                className="t-muted rounded-full px-4 py-2.5 text-sm font-medium hover:text-emerald-500"
              >
                {t.btn_cancel}
              </button>
              <button
                type="submit"
                disabled={joinState !== 'idle' || joinProfileLoading}
                className="btn-fill btn-fill-emerald inline-flex min-w-[160px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                {joinState === 'loading' ? (
                  <>
                    <svg className="spinner-ring h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.3" />
                      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                    <span>{t.state_loading}</span>
                  </>
                ) : joinState === 'success' ? (
                  <>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path className="check-path" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{t.state_success}</span>
                  </>
                ) : (
                  <span>{t.btn_confirm_join}</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div
        className={`modal-overlay fixed inset-0 z-[90] items-center justify-center p-4 ${leaveConfirmRequest ? 'flex' : 'hidden'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="leaveRosterTitle"
        onClick={(event) => { if (event.target === event.currentTarget && !leavingRequestId) setLeaveConfirmRequest(null); }}
      >
        <div className="surface-card t-border relative w-full max-w-md rounded-3xl border p-6 shadow-2xl">
          <h2 id="leaveRosterTitle" className="t-ink text-lg font-bold">
            {lang === 'en' ? 'Leave this roster?' : lang === 'ru' ? 'Покинуть состав?' : 'Heyətdən çıxılsın?'}
          </h2>
          <p className="t-muted mt-3 text-sm">{leaveConfirmMessage}</p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              disabled={Boolean(leavingRequestId)}
              onClick={() => setLeaveConfirmRequest(null)}
              className="t-muted rounded-full px-4 py-2.5 text-sm font-semibold hover:bg-emerald-500/10 disabled:opacity-50"
            >
              {lang === 'en' ? 'Cancel' : lang === 'ru' ? 'Отмена' : 'Ləğv et'}
            </button>
            <button
              type="button"
              disabled={Boolean(leavingRequestId)}
              onClick={() => { if (leaveConfirmRequest) void handleLeaveJoinedMatch(leaveConfirmRequest); }}
              className="rounded-full bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
            >
              {leavingRequestId
                ? (lang === 'en' ? 'Leaving…' : lang === 'ru' ? 'Выход…' : 'Çıxılır…')
                : (lang === 'en' ? 'Leave roster' : lang === 'ru' ? 'Покинуть состав' : 'Kadrodan çıx')}
            </button>
          </div>
        </div>
      </div>

      <div className={`modal-overlay fixed inset-0 z-[80] items-center justify-center p-4 ${organizerProfileOpen ? 'flex' : 'hidden'}`} role="dialog" aria-modal="true">
        <div className="surface-card relative w-full max-w-sm rounded-3xl p-6">
          <button type="button" onClick={() => setOrganizerProfileOpen(false)} className="t-muted absolute right-4 top-4 rounded-full p-2" aria-label={lang === 'en' ? 'Close' : lang === 'ru' ? 'Закрыть' : 'Bağla'}>
            <span aria-hidden="true">×</span>
          </button>
          <p className="t-muted text-xs font-semibold uppercase tracking-wider">{lang === 'en' ? 'Organizer profile' : lang === 'ru' ? 'Профиль организатора' : 'Təşkilatçı profili'}</p>
          {organizerProfileLoading ? (
            <p className="t-muted mt-4 text-sm">{lang === 'en' ? 'Loading…' : lang === 'ru' ? 'Загружается…' : 'Yüklənir…'}</p>
          ) : organizerProfile ? (
            <>
              <h3 className="t-ink mt-3 text-xl font-bold">{organizerProfile.full_name}</h3>
              <p className="t-muted mt-1 text-sm">{lang === 'en' ? 'Level' : lang === 'ru' ? 'Уровень' : 'Səviyyə'} · {organizerProfile.skill_level === 'professional' ? (lang === 'en' ? 'Professional' : lang === 'ru' ? 'Профессионал' : 'Peşəkar') : organizerProfile.skill_level === 'intermediate' ? (lang === 'en' ? 'Intermediate' : lang === 'ru' ? 'Средний' : 'Orta') : (lang === 'en' ? 'Amateur' : lang === 'ru' ? 'Любитель' : 'Həvəskar')}</p>
              <div className="t-bg-soft t-border mt-3 flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
                <div className="min-w-0">
                  <p className="t-muted text-[11px] font-semibold">{lang === 'en' ? 'Phone' : lang === 'ru' ? 'Телефон' : 'Telefon'}</p>
                  <p className="t-ink mt-0.5 truncate text-sm font-medium">{organizerProfile.phone || (lang === 'en' ? 'Not provided' : lang === 'ru' ? 'Не указан' : 'Daxil edilməyib')}</p>
                </div>
                {organizerProfile.phone && (
                  <button
                    type="button"
                    onClick={() => void copyOrganizerPhone()}
                    aria-label={organizerPhoneCopied ? (lang === 'en' ? 'Copied' : lang === 'ru' ? 'Скопировано' : 'Kopyalandı') : (lang === 'en' ? 'Copy phone number' : lang === 'ru' ? 'Скопировать номер' : 'Nömrəni kopyala')}
                    title={organizerPhoneCopied ? (lang === 'en' ? 'Copied' : lang === 'ru' ? 'Скопировано' : 'Kopyalandı') : (lang === 'en' ? 'Copy phone number' : lang === 'ru' ? 'Скопировать номер' : 'Nömrəni kopyala')}
                    className="t-ink inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 text-emerald-600 transition hover:bg-emerald-500/10"
                  >
                    {organizerPhoneCopied ? (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <rect x="8" y="8" width="12" height="12" rx="2" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
              <div className="mt-4 flex items-center gap-1" aria-label={`${organizerProfile.rating.toFixed(1)} / 5`}>
                {Array.from({ length: 5 }, (_, index) => user && user.id !== organizerProfileId ? (
                  <button key={index} type="button" onClick={() => setOrganizerRatingDraft(index + 1)} disabled={organizerRatingSaving}
                    aria-label={`${index + 1} / 5`} className={`text-xl leading-none disabled:opacity-50 ${index < Math.round(organizerProfile.rating) ? 'text-amber-400' : 't-muted'}`}>★</button>
                ) : <span key={index} className={index < Math.round(organizerProfile.rating) ? 'text-amber-400' : 't-muted'}>★</span>)}
                <span className="t-ink ml-2 text-sm font-bold">{organizerProfile.rating.toFixed(1)} / 5</span>
              </div>
              {user && user.id !== organizerProfileId && (
                <div className="mt-4">
                  <p className="t-ink text-sm font-semibold">{lang === 'en' ? 'Rate this organizer' : lang === 'ru' ? 'Оцените организатора' : 'Təşkilatçını qiymətləndir'}</p>
                  <div className="mt-1 flex items-center gap-2">
                    {Array.from({ length: 5 }, (_, index) => (
                      <button key={index} type="button" onClick={() => setOrganizerRatingDraft(index + 1)} disabled={organizerRatingSaving}
                        aria-label={`${index + 1} / 5`} className={`text-2xl leading-none disabled:opacity-50 ${index < (organizerRatingDraft ?? organizerProfile.user_rating ?? 0) ? 'text-amber-400' : 't-muted'}`}>★</button>
                    ))}
                  </div>
                  <p className="t-muted mt-1 text-xs">{organizerProfile.user_rating
                    ? (lang === 'en' ? 'Select a new rating, then confirm.' : lang === 'ru' ? 'Выберите новую оценку и подтвердите.' : 'Yeni qiymət seçib təsdiqləyin.')
                    : (lang === 'en' ? 'Select a rating, then confirm.' : lang === 'ru' ? 'Выберите оценку и подтвердите.' : 'Qiymət seçib təsdiqləyin.')}</p>
                  <button type="button" onClick={() => organizerRatingDraft && void submitOrganizerRating(organizerRatingDraft)}
                    disabled={!organizerRatingDraft || organizerRatingSaving}
                    className="btn-fill btn-fill-emerald mt-3 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50">
                    {organizerRatingSaving ? (lang === 'en' ? 'Saving…' : lang === 'ru' ? 'Сохраняем…' : 'Yadda saxlanır…') : (lang === 'en' ? 'Confirm rating' : lang === 'ru' ? 'Подтвердить оценку' : 'Reytinqi təsdiqlə')}
                  </button>
                </div>
              )}
              {organizerRatingMessage && <p className="t-muted mt-2 text-xs" role="status">{organizerRatingMessage}</p>}
              {!user && <Link href="/login" className="mt-2 inline-block text-xs font-semibold text-emerald-600 underline">{lang === 'en' ? 'Sign in to rate' : lang === 'ru' ? 'Войдите, чтобы оценить' : 'Qiymətləndirmək üçün daxil olun'}</Link>}
              {user?.id === organizerProfileId && <p className="t-muted mt-2 text-xs">{lang === 'en' ? 'You cannot rate your own profile.' : lang === 'ru' ? 'Нельзя оценить свой профиль.' : 'Öz profilinizi qiymətləndirə bilməzsiniz.'}</p>}
            </>
          ) : (
            <p className="t-muted mt-4 text-sm">{lang === 'en' ? 'Profile information is unavailable.' : lang === 'ru' ? 'Данные профиля недоступны.' : 'Profil məlumatı tapılmadı.'}</p>
          )}
        </div>
      </div>

      <div
        className={`modal-overlay fixed inset-0 z-[85] items-center justify-center p-4 ${createLimitMatch ? 'flex' : 'hidden'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="createLimitTitle"
        onClick={(event) => { if (event.target === event.currentTarget) setCreateLimitMatch(null); }}
      >
        <div className="surface-card t-border relative w-full max-w-md rounded-3xl border p-6 shadow-2xl">
          <h2 id="createLimitTitle" className="t-ink text-lg font-bold">
            {lang === 'en' ? 'You already have an active match' : lang === 'ru' ? 'У вас уже есть активная игра' : 'Artıq aktiv oyununuz var'}
          </h2>
          <p className="t-muted mt-2 text-sm">
            {lang === 'en'
              ? 'You can create one active match at a time. Finish or cancel your current match before creating another.'
              : lang === 'ru'
                ? 'Можно создать только одну активную игру. Завершите или отмените текущую игру, прежде чем создавать новую.'
                : 'Eyni anda yalnız bir aktiv oyun yarada bilərsiniz. Yeni oyun yaratmaq üçün əvvəlki oyunu tamamlayın və ya ləğv edin.'}
          </p>
          {createLimitMatch && (
            <div className="t-bg-soft t-border mt-4 rounded-2xl border p-4">
              <p className="t-ink font-bold">{createLimitMatch.venue}</p>
              <p className="t-muted mt-1 text-xs">{createLimitMatch.district} · {formatMatchDate(createLimitMatch.match_date, lang)} · {createLimitMatch.time}</p>
            </div>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setCreateLimitMatch(null)} className="t-muted rounded-full px-4 py-2.5 text-sm font-semibold hover:bg-emerald-500/10">
              {lang === 'en' ? 'Close' : lang === 'ru' ? 'Закрыть' : 'Bağla'}
            </button>
            <Link href="/profile" onClick={() => setCreateLimitMatch(null)} className="btn-fill btn-fill-emerald rounded-full px-5 py-2.5 text-sm font-semibold">
              {lang === 'en' ? 'My matches' : lang === 'ru' ? 'Мои игры' : 'Oyunlarım'}
            </Link>
          </div>
        </div>
      </div>

      {/* =========================================================
          MODAL 2: + YARAT (Create Match + Live Prepend + State/Success)
      ========================================================== */}
      <div
        id="createModal"
        className={`modal-overlay fixed inset-0 z-[75] items-center justify-center overflow-y-auto p-3 [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 ${
          createOpen ? 'flex' : 'hidden'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div className="surface-card relative my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-7">
          <button
            type="button"
            onClick={() => setCreateOpen(false)}
            className="t-muted absolute right-4 top-4 rounded-full p-2 transition hover:bg-emerald-500/10 hover:text-emerald-500"
            aria-label="Bağla"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
            <span>+</span>
            <span>{t.cta_create}</span>
          </span>
          <h3 className="t-ink mt-3 text-xl font-bold">{editingMatch ? (lang === 'en' ? 'Edit game' : lang === 'ru' ? 'Редактировать игру' : 'Oyunu redaktə et') : t.modal_create_title}</h3>

          <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="createVenue" className="t-muted block text-xs font-semibold">
                  {t.field_venue}
                </label>
                <input
                  id="createVenue"
                  type="text"
                  value={createVenue}
                  onChange={(e) => setCreateVenue(e.target.value)}
                  className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  placeholder="Gənclik Arena"
                />
              </div>
              <div>
                <label htmlFor="createDistrict" className="t-muted block text-xs font-semibold">
                  {t.field_district}
                </label>
                <select
                  id="createDistrict"
                  value={createDistrict}
                  onChange={(e) => setCreateDistrict(e.target.value)}
                  className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  {BAKU_DISTRICTS.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="createSkillLevel" className="t-muted block text-xs font-semibold">
                {lang === 'en' ? 'Required player level' : lang === 'ru' ? 'Уровень игроков' : 'Tələb olunan oyunçu səviyyəsi'}
              </label>
              <select
                id="createSkillLevel"
                value={createSkillLevel}
                onChange={(event) => setCreateSkillLevel(event.target.value as SkillLevel)}
                className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="amateur">{skillLevelLabel(lang, 'amateur')}</option>
                <option value="intermediate">{skillLevelLabel(lang, 'intermediate')}</option>
                <option value="professional">{skillLevelLabel(lang, 'professional')}</option>
              </select>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div>
                <label htmlFor="createFormat" className="t-muted block text-xs font-semibold">
                  {t.field_format}
                </label>
                <select
                  id="createFormat"
                  value={createFormat}
                  onChange={(e) => {
                    const nextFormat = e.target.value as MatchFormat;
                    const limit = (nextFormat === '5v5' ? 10 : nextFormat === '7v7' ? 14 : 12) - 1;
                    setCreateFormat(nextFormat);
                    setCreateNeededCount((current) => String(Math.min(Number(current) || 0, limit)));
                    setCreateRoleCounts((counts) => {
                      const next = { ...counts };
                      let remaining = limit;
                      for (const position of ['gk', 'def', 'fwd'] as const) {
                        next[position] = Math.min(counts[position], remaining);
                        remaining -= next[position];
                      }
                      next.player = 0;
                      return next;
                    });
                  }}
                  className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-2.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  <option value="5v5">5v5</option>
                  <option value="6v6">6v6</option>
                  <option value="7v7">7v7</option>
                </select>
              </div>
              <div className="col-span-3">
                <label htmlFor="createNeededCount" className="t-muted block text-xs font-semibold">
                  {lang === 'en' ? 'Players needed' : lang === 'ru' ? 'Сколько игроков нужно' : 'Lazım olan oyunçu sayı'}
                </label>
                <input
                  id="createNeededCount"
                  type="number"
                  required
                  min={0}
                  max={(createFormat === '5v5' ? 10 : createFormat === '7v7' ? 14 : 12) - 1}
                  value={Number(createNeededCount) === 0 ? '' : createNeededCount}
                  onChange={(event) => {
                    const formatLimit = (createFormat === '5v5' ? 10 : createFormat === '7v7' ? 14 : 12) - 1;
                    const nextTotal = Math.min(formatLimit, Math.max(0, Number(event.target.value) || 0));
                    setCreateNeededCount(String(nextTotal));
                  }}
                  className="number-input-no-spinner t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="col-span-4">
                <label className="t-muted block text-xs font-semibold">{t.field_needed_pos}</label>
                <div className="mt-1.5 space-y-2">
                  {(['gk', 'def', 'fwd'] as const).map((role) => (
                    <label key={role} className="t-bg-soft t-border t-ink flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm">
                      <span>{roleLabel(lang, role)}</span>
                      <input
                        aria-label={`${roleLabel(lang, role)} ${lang === 'en' ? 'count' : lang === 'ru' ? 'количество' : 'sayı'}`}
                        type="number"
                        min={0}
                        value={createRoleCounts[role] === 0 ? '' : createRoleCounts[role]}
                        onChange={(event) => setCreateRoleCounts((counts) => ({
                          ...counts,
                          [role]: Math.max(0, Number(event.target.value) || 0),
                        }))}
                        className="number-input-no-spinner t-bg-soft t-border t-ink w-20 rounded-lg border px-2 py-1.5 text-right tabular-nums"
                      />
                    </label>
                  ))}
                  <p className="t-muted text-xs">
                    {lang === 'en' ? 'Allocated' : lang === 'ru' ? 'Распределено' : 'Bölüşdürülüb'}: {Object.values(createRoleCounts).reduce((sum, count) => sum + count, 0)} / {createNeededCount}
                  </p>
                </div>
              </div>
              <div className="col-span-4">
                <label htmlFor="createDate" className="t-muted block text-xs font-semibold">
                  {lang === 'en' ? 'Date' : lang === 'ru' ? 'Дата' : 'Tarix'}
                </label>
                {isAppleMobile ? (
                  <div className="t-bg-soft t-border relative mt-1.5 flex min-h-[52px] min-w-0 w-full items-center rounded-xl border px-3.5 py-2.5 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
                    <span className="t-ink pointer-events-none block w-full text-center text-sm font-medium">
                      {formatMatchDate(createDate, lang)}
                    </span>
                    <input
                      id="createDate"
                      type="date"
                      required
                      min={getBakuDate()}
                      value={createDate}
                      aria-label={lang === 'en' ? 'Match date' : lang === 'ru' ? 'Дата игры' : 'Oyun tarixi'}
                      onChange={(event) => setCreateDate(event.target.value)}
                      className="absolute inset-0 h-full min-w-0 w-full cursor-pointer opacity-0"
                    />
                  </div>
                ) : (
                  <input
                    id="createDate"
                    type="date"
                    required
                    min={getBakuDate()}
                    value={createDate}
                    aria-label={lang === 'en' ? 'Match date' : lang === 'ru' ? 'Дата игры' : 'Oyun tarixi'}
                    onChange={(event) => setCreateDate(event.target.value)}
                    className="t-bg-soft t-border t-ink mt-1.5 block min-w-0 w-full rounded-xl border px-3 py-2.5 text-base focus:border-emerald-500 focus:outline-none sm:text-sm"
                  />
                )}
              </div>
              <div className="col-span-4 grid min-w-0 grid-cols-2 gap-3">
                <div className="min-w-0">
                <label htmlFor="createTime" className="t-muted block text-xs font-semibold">
                    {t.field_time}
                </label>
                  <div className="mt-1.5 flex min-w-0 items-center gap-2">
                    <select
                      id="createTimeHour"
                      aria-label={lang === 'en' ? 'Hour' : lang === 'ru' ? 'Часы' : 'Saat'}
                      value={createTime.split(':')[0]}
                      onChange={(event) => setCreateTime(`${event.target.value}:${createTime.split(':')[1] ?? '00'}`)}
                      className="t-bg-soft t-border t-ink tabular-nums min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-base focus:border-emerald-500 focus:outline-none sm:text-sm"
                    >
                      {Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0')).map((hour) => <option key={hour} value={hour}>{hour}</option>)}
                    </select>
                    <span className="t-muted text-lg font-semibold">:</span>
                    <select
                      id="createTimeMinute"
                      aria-label={lang === 'en' ? 'Minute' : lang === 'ru' ? 'Минуты' : 'Dəqiqə'}
                      value={createTime.split(':')[1] ?? '00'}
                      onChange={(event) => setCreateTime(`${createTime.split(':')[0]}:${event.target.value}`)}
                      className="t-bg-soft t-border t-ink tabular-nums min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-base focus:border-emerald-500 focus:outline-none sm:text-sm"
                    >
                      {Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0')).map((minute) => <option key={minute} value={minute}>{minute}</option>)}
                    </select>
                  </div>
                </div>
                <div className="min-w-0">
                <label htmlFor="createPrice" className="t-muted block text-xs font-semibold">
                  {t.field_price}
                </label>
                <input
                  id="createPrice"
                  type="number"
                  min={3}
                  value={createPrice}
                  onChange={(e) => setCreatePrice(e.target.value)}
                  className="t-bg-soft t-border t-ink tabular-nums mt-1.5 block min-w-0 max-w-full w-full rounded-xl border px-3 py-2.5 text-base focus:border-emerald-500 focus:outline-none sm:text-sm"
                />
                </div>
              </div>
            </div>

            {createFeedback && (
              <div className="rounded-xl bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-500">
                {createFeedback}
                {usingSupabase && !user && (
                  <Link href="/login" className="ml-2 underline">
                    Giriş et →
                  </Link>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              {editingMatch && (
                <button type="button" onClick={() => { setCreateFeedback(null); setDeleteMatchConfirmOpen(true); }} disabled={deleteMatchLoading}
                  className="rounded-full bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-500 disabled:opacity-50">
                  {deleteMatchLoading ? (lang === 'en' ? 'Deleting…' : lang === 'ru' ? 'Удаление…' : 'Silinir…') : (lang === 'en' ? 'Delete game' : lang === 'ru' ? 'Удалить игру' : 'Oyunu sil')}
                </button>
              )}
              <div className="ml-auto flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="t-muted rounded-full px-4 py-2.5 text-sm font-medium hover:text-emerald-500"
                >
                  {t.btn_cancel}
                </button>
              <button
                type="submit"
                disabled={createState !== 'idle' || deleteMatchLoading}
                className="btn-fill btn-fill-emerald inline-flex min-w-[155px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                {createState === 'loading' ? (
                  <>
                    <svg className="spinner-ring h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.3" />
                      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                    <span>{t.state_loading}</span>
                  </>
                ) : createState === 'success' ? (
                  <>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path className="check-path" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{t.state_success}</span>
                  </>
                ) : (
                  <span>{t.btn_publish}</span>
                )}
              </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      {deleteMatchConfirmOpen && editingMatch && (
        <div className="modal-overlay fixed inset-0 z-[90] flex items-center justify-center p-4" role="presentation">
          <div className="surface-card w-full max-w-sm rounded-3xl p-6" role="dialog" aria-modal="true" aria-labelledby="deleteMatchTitle">
            <h3 id="deleteMatchTitle" className="t-ink text-lg font-bold">Bu oyunu silmek isteyirsiniz?</h3>
            <p className="t-muted mt-2 text-sm">Bu emeliyyati geri qaytarmaq mumkun deyil.</p>
            {createFeedback && <p role="alert" className="mt-3 text-sm text-red-500">{createFeedback}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteMatchConfirmOpen(false)} className="t-muted rounded-full px-4 py-2 text-sm">
                Legv et
              </button>
              <button type="button" onClick={() => void handleDeleteMatch()} disabled={deleteMatchLoading} className="rounded-full bg-red-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {deleteMatchLoading ? 'Silinir...' : 'Oyunu sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
