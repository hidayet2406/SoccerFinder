'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Check, X, Calendar, User, House } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { createClient } from '@/lib/supabase/client';
import { formatMatchDate } from '@/lib/match-date';
import { formatAzerbaijanPhoneLocal, getAzerbaijanPhoneDigits } from '@/lib/azerbaijan-phone';
import type { MatchRequestRecord, ReservationRecord, SkillLevel } from '@/lib/types';

interface MyMatch {
  id: string;
  venue: string;
  district: string;
  start_time: string;
  match_date: string;
  format: string;
  filled_players: number;
  max_players: number;
  status: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, authLoading, supabaseReady, signOut, lang } = useApp();
  const copy = {
    az: { cabinet: 'Şəxsi Kabinet', edit: 'Profili redaktə et', editButton: 'Redaktə et', save: 'Yadda saxla', name: 'Ad və soyad', phone: 'Telefon', district: 'Rayon', position: 'Mövqe', saving: 'Saxlanılır...', incoming: 'Gələn qoşulma sorğuları', mine: 'Mənim yaratdığım oyunlar', sent: 'Göndərdiyim sorğular' },
    en: { cabinet: 'My Account', edit: 'Edit profile', editButton: 'Edit', save: 'Save changes', name: 'Full name', phone: 'Phone', district: 'District', position: 'Position', saving: 'Saving...', incoming: 'Incoming join requests', mine: 'Matches I created', sent: 'Requests I sent' },
    ru: { cabinet: 'Личный кабинет', edit: 'Редактировать профиль', editButton: 'Изменить', save: 'Сохранить', name: 'Имя и фамилия', phone: 'Телефон', district: 'Район', position: 'Позиция', saving: 'Сохранение...', incoming: 'Входящие заявки', mine: 'Созданные мной матчи', sent: 'Мои заявки' },
  }[lang];

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('amateur');
  const [rating, setRating] = useState(5);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [viewOrganizer, setViewOrganizer] = useState<{ id: string; name: string; phone: string | null; skillLevel: string; rating: number } | null>(null);
  const [organizerLoading, setOrganizerLoading] = useState(false);

  const [myMatches, setMyMatches] = useState<MyMatch[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<MatchRequestRecord[]>([]);
  const [myRequests, setMyRequests] = useState<MatchRequestRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const loadAll = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !user) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    try {
      const [profileRes, matchesRes, sentReqRes, resvRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase
          .from('matches')
          .select('id, venue, district, start_time, match_date, format, filled_players, max_players, status')
          .eq('organizer_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('match_requests')
          .select('*, matches(id, venue, district, start_time, match_date, format, price_per_player, organizer_id, organizer_name, organizer_rating)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('reservations')
          .select('*, pitches(id, name, district, price_per_hour)')
          .eq('user_id', user.id)
          .order('reservation_date', { ascending: false }),
      ]);

      const metadataName = [user.user_metadata?.full_name, user.user_metadata?.name]
        .find((value): value is string => typeof value === 'string' && value.trim().length > 0);
      setFullName(profileRes.data?.full_name?.trim() || metadataName?.trim() || '');

      if (profileRes.data) {
        setPhone(getAzerbaijanPhoneDigits(profileRes.data.phone || ''));
        setSkillLevel((profileRes.data.skill_level as SkillLevel) || 'amateur');
        setRating(Math.max(0, Math.min(5, Number(profileRes.data.rating ?? 5))));
      }

      const ownMatches = (matchesRes.data as MyMatch[]) ?? [];
      setMyMatches(ownMatches);
      setMyRequests((sentReqRes.data as MatchRequestRecord[]) ?? []);
      setReservations((resvRes.data as ReservationRecord[]) ?? []);

      if (ownMatches.length > 0) {
        const matchIds = ownMatches.map((m) => m.id);
        const { data: inc } = await supabase
          .from('match_requests')
          .select('*, matches(id, venue, district, start_time, match_date, format, price_per_player)')
          .in('match_id', matchIds)
          .order('created_at', { ascending: false });
        setIncomingRequests((inc as MatchRequestRecord[]) ?? []);
      } else {
        setIncomingRequests([]);
      }
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && user) {
      loadAll();
    } else if (!authLoading && !user) {
      setLoadingData(false);
    }
  }, [authLoading, user, loadAll]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    // Fail closed: if an old cached UI still submits the form from the edit
    // action, enter edit mode instead of saving the unchanged profile.
    if (!editingProfile) {
      setProfileMsg(null);
      setEditingProfile(true);
      return;
    }
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, phone: `+994${phone}`, skill_level: skillLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg(data.error || 'Xəta baş verdi.');
      } else {
        setProfileMsg('Profil məlumatlarınız yeniləndi!');
        setEditingProfile(false);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestDecision = async (reqId: string, status: 'accepted' | 'rejected') => {
    const res = await fetch(`/api/match-requests/${reqId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAll();
    }
  };

  const openOrganizerProfile = async (id: string | null | undefined) => {
    if (!id) return;
    setViewOrganizer({ id, name: '', phone: null, skillLevel: 'amateur', rating: 5 });
    setOrganizerLoading(true);
    try {
      const response = await fetch(`/api/profiles/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Profil məlumatı yüklənmədi.');
      setViewOrganizer({
        id,
        name: data.profile.full_name,
        phone: data.profile.phone,
        skillLevel: data.profile.skill_level,
        rating: Number(data.profile.rating ?? 5),
      });
    } catch {
      setViewOrganizer(null);
    } finally {
      setOrganizerLoading(false);
    }
  };

  const handleCancelReservation = async (id: string) => {
    const res = await fetch(`/api/reservations?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAll();
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
    router.refresh();
  };

  if (!supabaseReady) {
    return (
      <>
        <Navbar minimal />
        <main className="mx-auto max-w-2xl px-4 py-20 text-center">
          <div className="surface-card rounded-3xl p-8">
            <h1 className="t-ink text-xl font-bold">Supabase hələ qoşulmayıb</h1>
            <p className="t-muted mt-2 text-sm">
              Profil, giriş və rezervasiya tarixçəsini aktivləşdirmək üçün `.env.local` faylını doldurun (DEPLOY.md).
            </p>
            <Link href="/" className="btn-fill btn-fill-emerald mt-6 inline-flex rounded-full px-6 py-2.5 text-sm font-semibold">
              Əsas səhifəyə qayıt
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (!authLoading && !user) {
    return (
      <>
        <Navbar minimal />
        <main className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="surface-card rounded-3xl p-8">
            <h1 className="t-ink text-xl font-bold">Profilə baxmaq üçün daxil olun</h1>
            <Link href="/login?next=/profile" className="btn-fill btn-fill-emerald mt-6 inline-flex rounded-full px-6 py-2.5 text-sm font-semibold">
              Giriş et
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar minimal />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">
              {copy.cabinet}
            </span>
            <h1 className="t-ink mt-1 text-3xl font-extrabold tracking-tight">
              Salam, <span className="editorial-serif t-emerald text-[1.12em]">{fullName || user?.email?.split('@')[0]}</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
          <Link href="/" aria-label={lang === 'en' ? 'Home' : lang === 'ru' ? 'Главная' : 'Ana səhifə'} title={lang === 'en' ? 'Home' : lang === 'ru' ? 'Главная' : 'Ana səhifə'}
            className="t-bg-soft t-border t-ink inline-flex h-10 w-10 items-center justify-center rounded-full border transition hover:border-emerald-500 hover:text-emerald-500">
            <House className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="t-bg-soft t-border t-ink inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition hover:border-red-500/40 hover:text-red-500"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Çıxış</span>
          </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Edit Profile Card */}
          <section className="surface-card space-y-4 rounded-3xl p-6 lg:col-span-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-500" />
              <h2 className="t-ink text-base font-bold">{copy.edit}</h2>
            </div>

            <form id="profileSaveForm" onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="profileFullName" className="t-muted block text-xs font-semibold">{copy.name}</label>
              <input
                id="profileFullName"
                type="text"
                required
                value={fullName}
                disabled={!editingProfile}
                onChange={(event) => setFullName(event.target.value)}
                className={`t-bg-soft t-border t-ink mt-1 w-full rounded-xl border px-3 py-2 text-sm disabled:cursor-default disabled:opacity-100 ${editingProfile ? 'focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/15' : ''}`}
              />
            </div>

            <div>
              <label htmlFor="profilePhone" className="t-muted block text-xs font-semibold">{copy.phone}</label>
              <div className={`t-bg-soft t-border t-ink mt-1 flex w-full items-center rounded-xl border text-sm disabled:opacity-100 ${editingProfile ? 'focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/15' : ''}`}>
                <span className="t-muted border-r px-3 py-2">+994</span>
                <input
                  id="profilePhone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  required
                  maxLength={12}
                  pattern="[0-9]{2} [0-9]{3} [0-9]{2} [0-9]{2}"
                  value={formatAzerbaijanPhoneLocal(phone)}
                  disabled={!editingProfile}
                  onChange={(event) => setPhone(getAzerbaijanPhoneDigits(event.target.value).slice(0, 9))}
                  placeholder="10 111 11 11"
                  className="t-ink min-w-0 flex-1 bg-transparent px-3 py-2 outline-none disabled:cursor-default"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profileSkillLevel" className="t-muted block text-xs font-semibold">
                {lang === 'en' ? 'Level' : lang === 'ru' ? 'Уровень' : 'Səviyyə'}
              </label>
              <select
                id="profileSkillLevel"
                value={skillLevel}
                disabled={!editingProfile}
                onChange={(event) => setSkillLevel(event.target.value as SkillLevel)}
                className={`t-bg-soft t-border t-ink mt-1 w-full rounded-xl border px-3 py-2 text-sm disabled:cursor-default disabled:opacity-100 ${editingProfile ? 'focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/15' : ''}`}
              >
                <option value="amateur">{lang === 'en' ? 'Amateur' : lang === 'ru' ? 'Любитель' : 'Həvəskar'}</option>
                <option value="intermediate">{lang === 'en' ? 'Intermediate' : lang === 'ru' ? 'Средний' : 'Orta'}</option>
                <option value="professional">{lang === 'en' ? 'Professional' : lang === 'ru' ? 'Профессионал' : 'Peşəkar'}</option>
              </select>
            </div>

            <div className="t-bg-soft t-border rounded-xl border px-3 py-3">
              <div className="t-muted text-xs font-semibold">{lang === 'en' ? 'Player rating' : lang === 'ru' ? 'Рейтинг игрока' : 'Oyunçu reytinqi'}</div>
              <div className="mt-1 flex items-center gap-1" aria-label={`${rating.toFixed(1)} / 5`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className={index < Math.round(rating) ? 'text-amber-400' : 't-muted'}>★</span>
                ))}
                <span className="t-ink ml-1 text-xs font-bold">{rating.toFixed(1)} / 5</span>
              </div>
            </div>

            {profileMsg && (
              <div className="rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-500">
                {profileMsg}
              </div>
            )}
            </form>

            {editingProfile ? (
              <button key="profile-save" form="profileSaveForm" type="submit" disabled={savingProfile} className="btn-fill btn-fill-emerald w-full rounded-full py-2.5 text-sm font-semibold">
                {savingProfile ? copy.saving : copy.save}
              </button>
            ) : (
              <button key="profile-edit" type="button" onClick={() => { setProfileMsg(null); setEditingProfile(true); }} className="btn-fill btn-fill-emerald w-full rounded-full py-2.5 text-sm font-semibold">
                {copy.editButton}
              </button>
            )}
          </section>

          {/* Right Column: Matches, Requests, Reservations */}
          <div className="space-y-6 lg:col-span-8">
            {/* Incoming Join Requests for my matches */}
            <section className="surface-card rounded-3xl p-6">
              <h2 className="t-ink text-base font-bold">{copy.incoming} ({incomingRequests.length})</h2>
              {loadingData ? (
                <p className="t-muted mt-3 text-xs">Yüklənir...</p>
              ) : incomingRequests.length === 0 ? (
                <p className="t-muted mt-3 text-xs">Hələ ki oyunlarınıza qoşulma sorğusu yoxdur.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {incomingRequests.map((req) => (
                    <div key={req.id} className="t-bg-soft t-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
                      <div>
                        <div className="t-ink text-sm font-bold">
                          {req.player_name} · <span className="text-emerald-500 uppercase">{req.role}</span>
                        </div>
                        <div className="t-muted text-xs">
                          {req.matches?.venue} ({formatMatchDate(req.matches?.match_date, lang)} · {req.matches?.start_time}) · {req.player_phone}
                        </div>
                      </div>
                      {req.status === 'pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRequestDecision(req.id, 'accepted')}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Check className="h-3.5 w-3.5" /> Qəbul
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDecision(req.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-500"
                          >
                            <X className="h-3.5 w-3.5" /> Rədd
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            req.status === 'accepted'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-red-500/15 text-red-500'
                          }`}
                        >
                          {req.status === 'accepted' ? 'Qəbul edildi' : 'Rədd edildi'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* My Matches */}
            <section className="surface-card rounded-3xl p-6">
              <h2 className="t-ink text-base font-bold">{copy.mine} ({myMatches.length})</h2>
              {myMatches.length === 0 ? (
                <p className="t-muted mt-3 text-xs">Hələ oyun yaratmamısınız.</p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {myMatches.map((m) => (
                    <div key={m.id} className="t-bg-soft t-border rounded-2xl border p-4">
                      <div className="t-ink text-sm font-bold">{m.venue}</div>
                      <div className="t-muted mt-0.5 text-xs">
                        {m.district} · {formatMatchDate(m.match_date, lang)} · {m.start_time} · {m.format}
                      </div>
                      <div className="mt-2 text-xs font-semibold text-emerald-500">
                        {m.filled_players}/{m.max_players} oyunçu · {m.status}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* My Sent Requests */}
            <section className="surface-card rounded-3xl p-6">
              <h2 className="t-ink text-base font-bold">{copy.sent} ({myRequests.length})</h2>
              {myRequests.length === 0 ? (
                <p className="t-muted mt-3 text-xs">Hələ heç bir oyuna qoşulma sorğusu göndərməmisiniz.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {myRequests.map((req) => (
                    <div key={req.id} className="t-bg-soft t-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs">
                      <div>
                        <span className="t-ink font-bold">{req.matches?.venue || 'Oyun'}</span>
                        <span className="t-muted ml-2">{formatMatchDate(req.matches?.match_date, lang)} · {req.matches?.start_time}</span>
                        {req.matches?.organizer_id && (
                          <div className="mt-2">
                            <span className="t-muted">{lang === 'en' ? 'Organizer' : lang === 'ru' ? 'Организатор' : 'Təşkilatçı'}: </span>
                            <button
                              type="button"
                              onClick={() => void openOrganizerProfile(req.matches?.organizer_id)}
                              className="t-ink font-semibold underline decoration-emerald-500/50 underline-offset-2"
                            >
                              {req.matches.organizer_name || (lang === 'en' ? 'View profile' : lang === 'ru' ? 'Открыть профиль' : 'Profilə bax')}
                            </button>
                            <span className="ml-2 font-bold text-amber-500">{req.matches.organizer_rating || '5.0 ★'}</span>
                          </div>
                        )}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          req.status === 'accepted'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : req.status === 'rejected'
                            ? 'bg-red-500/15 text-red-500'
                            : req.status === 'withdrawn'
                            ? 't-bg-soft t-muted'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {req.status === 'accepted' ? 'Qəbul edildi' : req.status === 'rejected' ? 'Rədd edildi' : req.status === 'withdrawn' ? 'Heyətdən çıxıb' : 'Gözləmədə'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* My Pitch Reservations */}
            <section className="surface-card rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="t-ink flex items-center gap-2 text-base font-bold">
                  <Calendar className="h-4 w-4 text-emerald-500" />
                  <span>Rezervasiyalarım ({reservations.length})</span>
                </h2>
                <Link href="/rezervasiya" className="text-xs font-bold text-emerald-500 hover:underline">
                  + Yeni rezervasiya
                </Link>
              </div>
              {reservations.length === 0 ? (
                <p className="t-muted mt-3 text-xs">Hələ aktiv meydança rezervasiyanız yoxdur.</p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {reservations.map((r) => (
                    <div key={r.id} className="t-bg-soft t-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs">
                      <div>
                        <div className="t-ink font-bold">{r.pitches?.name || 'Meydança'}</div>
                        <div className="t-muted">
                          {r.reservation_date} · {String(r.start_hour).padStart(2, '0')}:00 · {r.player_count} oyunçu
                        </div>
                      </div>
                      {r.status === 'confirmed' ? (
                        <button
                          type="button"
                          onClick={() => handleCancelReservation(r.id)}
                          className="rounded-full bg-red-500/15 px-3 py-1 font-semibold text-red-500 hover:bg-red-500 hover:text-white"
                        >
                          Ləğv et
                        </button>
                      ) : (
                        <span className="t-muted font-semibold">Ləğv edilib</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      {viewOrganizer && (
        <div
          className="modal-overlay fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profileOrganizerTitle"
          onClick={(event) => { if (event.target === event.currentTarget) setViewOrganizer(null); }}
        >
          <div className="surface-card t-border relative w-full max-w-md rounded-3xl border p-6 shadow-2xl">
            <button type="button" onClick={() => setViewOrganizer(null)} className="t-muted absolute right-3 top-3 rounded-full p-2 hover:bg-emerald-500/10" aria-label="Bağla">
              <X className="h-5 w-5" />
            </button>
            <p className="t-muted text-xs font-semibold uppercase tracking-wider">{lang === 'en' ? 'Organizer profile' : lang === 'ru' ? 'Профиль организатора' : 'Təşkilatçı profili'}</p>
            {organizerLoading ? (
              <p className="t-muted mt-5 text-sm">{lang === 'en' ? 'Loading…' : lang === 'ru' ? 'Загрузка…' : 'Yüklənir…'}</p>
            ) : (
              <>
                <h2 id="profileOrganizerTitle" className="t-ink mt-3 text-xl font-bold">{viewOrganizer.name}</h2>
                <p className="t-muted mt-1 text-sm">
                  {lang === 'en' ? 'Level' : lang === 'ru' ? 'Уровень' : 'Səviyyə'} · {viewOrganizer.skillLevel === 'professional'
                    ? (lang === 'en' ? 'Professional' : lang === 'ru' ? 'Профессионал' : 'Peşəkar')
                    : viewOrganizer.skillLevel === 'intermediate'
                      ? (lang === 'en' ? 'Intermediate' : lang === 'ru' ? 'Средний' : 'Orta')
                      : (lang === 'en' ? 'Amateur' : lang === 'ru' ? 'Любитель' : 'Həvəskar')}
                </p>
                <div className="t-bg-soft t-border mt-4 rounded-2xl border p-4">
                  <p className="t-muted text-xs font-semibold">{lang === 'en' ? 'Phone' : lang === 'ru' ? 'Телефон' : 'Telefon'}</p>
                  <p className="t-ink mt-1 text-sm font-medium">{viewOrganizer.phone || (lang === 'en' ? 'Not provided' : lang === 'ru' ? 'Не указан' : 'Daxil edilməyib')}</p>
                </div>
                <div className="mt-4 flex items-center gap-1" aria-label={`${viewOrganizer.rating.toFixed(1)} / 5`}>
                  {Array.from({ length: 5 }, (_, index) => <span key={index} className={index < Math.round(viewOrganizer.rating) ? 'text-amber-400' : 't-muted'}>★</span>)}
                  <span className="t-ink ml-2 text-sm font-bold">{viewOrganizer.rating.toFixed(1)} / 5</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
