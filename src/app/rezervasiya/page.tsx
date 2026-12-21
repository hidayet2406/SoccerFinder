'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Calendar, Clock, MapPin, Users, CheckCircle2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { FALLBACK_PITCHES } from '@/lib/seed-data';
import type { PitchItem } from '@/lib/types';

function ReservationContent() {
  const { user, supabaseReady } = useApp();
  const searchParams = useSearchParams();
  const preselectedPitch = searchParams.get('pitch');

  const [pitches, setPitches] = useState<PitchItem[]>(FALLBACK_PITCHES);
  const [selectedPitchId, setSelectedPitchId] = useState<string>(
    preselectedPitch || FALLBACK_PITCHES[0].id
  );
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [bookedHours, setBookedHours] = useState<number[]>([]);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [playerCount, setPlayerCount] = useState<number>(12);
  const [notes, setNotes] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/pitches')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.pitches) && data.pitches.length > 0) {
          const mapped: PitchItem[] = data.pitches.map((p: Record<string, unknown>) => ({
            id: String(p.id),
            name: String(p.name),
            district: String(p.district),
            address: p.address ? String(p.address) : 'Bakı',
            rating: Number(p.rating ?? 4.8).toFixed(1),
            turf: String(p.turf ?? '4G FIFA Pro'),
            lighting: String(p.lighting ?? 'LED 1200 Lux'),
            price: Number(p.price_per_hour ?? p.price ?? 95),
            slots: Number(p.slots_tonight ?? p.slots ?? 2),
            open_hour: Number(p.open_hour ?? 9),
            close_hour: Number(p.close_hour ?? 24),
          }));
          setPitches(mapped);
          if (preselectedPitch && mapped.some((x) => x.id === preselectedPitch)) {
            setSelectedPitchId(preselectedPitch);
          } else {
            setSelectedPitchId(mapped[0].id);
          }
        }
      })
      .catch(() => null);
  }, [preselectedPitch]);

  useEffect(() => {
    if (!selectedPitchId || !date) return;
    setLoadingSlots(true);
    setSelectedHour(null);
    fetch(`/api/reservations?pitch_id=${encodeURIComponent(selectedPitchId)}&date=${encodeURIComponent(date)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.bookedHours)) {
          setBookedHours(data.bookedHours);
        } else {
          setBookedHours([]);
        }
      })
      .catch(() => setBookedHours([]))
      .finally(() => setLoadingSlots(false));
  }, [selectedPitchId, date]);

  const currentPitch = pitches.find((p) => p.id === selectedPitchId) || pitches[0];
  const openHour = currentPitch?.open_hour ?? 9;
  const closeHour = currentPitch?.close_hour ?? 24;
  const hours: number[] = [];
  for (let h = openHour; h < closeHour; h++) {
    hours.push(h);
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (selectedHour === null) {
      setFeedback({ type: 'error', text: 'Zəhmət olmasa boş bir saat seçin.' });
      return;
    }

    if (!supabaseReady) {
      setBookedHours((prev) => [...prev, selectedHour]);
      setFeedback({
        type: 'success',
        text: `${currentPitch.name} — ${date} saat ${String(selectedHour).padStart(2, '0')}:00 üçün demo rezervasiya qeyd edildi (ödəniş yerində edilir).`,
      });
      setSelectedHour(null);
      return;
    }

    if (!user) {
      setFeedback({
        type: 'error',
        text: 'Rezervasiyanı təsdiqləmək üçün əvvəlcə hesaba daxil olun.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pitch_id: currentPitch.id,
          reservation_date: date,
          start_hour: selectedHour,
          duration_hours: 1,
          player_count: playerCount,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Rezervasiya alınmadı.' });
        return;
      }
      setBookedHours((prev) => [...prev, selectedHour]);
      setSelectedHour(null);
      setNotes('');
      setFeedback({
        type: 'success',
        text: 'Rezervasiyanız uğurla təsdiqləndi! Ödəniş meydançada yerində edilir.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Şəbəkə xətası baş verdi.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">
            Onlayn Rezervasiya
          </span>
          <h1 className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Meydança <span className="editorial-serif t-emerald text-[1.12em]">rezerv et</span>
          </h1>
          <p className="t-muted mt-2 max-w-xl text-sm sm:text-base">
            Meydança, tarix və boş saatı seçin. Qiymətlər yalnız məlumat üçündür — ödəniş yerində edilir.
          </p>
        </div>
        <Link
          href="/"
          className="t-muted text-sm font-semibold transition hover:text-emerald-500"
        >
          ← Əsas səhifə
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Step 1: Pitches List */}
        <div className="space-y-3 lg:col-span-5">
          <div className="t-muted text-xs font-semibold uppercase tracking-wider">
            1. Meydança seç
          </div>
          {pitches.map((p) => {
            const active = p.id === selectedPitchId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPitchId(p.id)}
                className={`surface-card w-full rounded-2xl p-4 text-left transition ${
                  active ? 'glow-border-active' : 'hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="t-ink text-base font-bold">{p.name}</div>
                    <div className="t-muted mt-0.5 flex items-center gap-1.5 text-xs">
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                      <span>{p.district} · {p.turf}</span>
                    </div>
                  </div>
                  <span className="tabular-nums text-sm font-bold text-emerald-500">
                    {p.price} AZN/saat
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step 2-4: Date, Hour Slots, Player Count & Confirm */}
        <form onSubmit={handleConfirm} className="surface-card space-y-6 rounded-3xl p-6 sm:p-7 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="resDate" className="t-muted flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                <span>2. Tarix seç</span>
              </label>
              <input
                id="resDate"
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
                className="t-bg-soft t-border t-ink mt-2 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="resPlayers" className="t-muted flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                <Users className="h-3.5 w-3.5 text-emerald-500" />
                <span>3. Oyunçu sayı</span>
              </label>
              <input
                id="resPlayers"
                type="number"
                min={6}
                max={20}
                value={playerCount}
                onChange={(e) => setPlayerCount(Number(e.target.value))}
                className="t-bg-soft t-border t-ink tabular-nums mt-2 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <div className="t-muted mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-500" />
                <span>4. Saat seç ({loadingSlots ? 'yoxlanılır...' : 'boş / dolu'})</span>
              </span>
              <span className="text-[11px] normal-case text-emerald-500">
                Boş saatları seçə bilərsiniz
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {hours.map((h) => {
                const isBooked = bookedHours.includes(h);
                const isSelected = selectedHour === h;
                return (
                  <button
                    key={h}
                    type="button"
                    disabled={isBooked}
                    onClick={() => setSelectedHour(h)}
                    className={`tabular-nums rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                      isBooked
                        ? 't-border t-muted cursor-not-allowed opacity-40 line-through'
                        : isSelected
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                        : 't-bg-soft t-border t-ink hover:border-emerald-500/60'
                    }`}
                  >
                    {String(h).padStart(2, '0')}:00
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="resNotes" className="t-muted block text-xs font-semibold uppercase tracking-wider">
              Qeyd (istəyə bağlı)
            </label>
            <input
              id="resNotes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Məs: jilet və top lazım olacaq"
              className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="t-bg-soft t-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
            <div>
              <div className="t-ink text-sm font-bold">{currentPitch?.name}</div>
              <div className="t-muted text-xs">
                {date}
                {selectedHour !== null ? ` · ${String(selectedHour).padStart(2, '0')}:00` : ' · saat seçilməyib'} ·{' '}
                {playerCount} oyunçu
              </div>
            </div>
            <div className="text-right">
              <div className="tabular-nums text-lg font-extrabold text-emerald-500">
                {currentPitch?.price} AZN
              </div>
              <div className="t-muted text-[11px]">yerində ödənilir</div>
            </div>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl px-4 py-3 text-xs font-semibold ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-red-500/15 text-red-500'
              }`}
            >
              {feedback.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>
                {feedback.text}{' '}
                {feedback.type === 'error' && !user && supabaseReady && (
                  <Link href="/login?next=/rezervasiya" className="underline">
                    Giriş et →
                  </Link>
                )}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || selectedHour === null}
            className="btn-fill btn-fill-emerald w-full rounded-full py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Təsdiqlənir...' : 'Rezervasiyanı təsdiqlə'}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function ReservationPage() {
  return (
    <>
      <Navbar minimal />
      <Suspense fallback={<div className="p-16 text-center text-sm">Yüklənir...</div>}>
        <ReservationContent />
      </Suspense>
    </>
  );
}
