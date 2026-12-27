'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shield, MapPin, Clock, Plus, Trash2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { BAKU_DISTRICTS } from '@/lib/seed-data';
import { formatAzerbaijanPhoneLocal } from '@/lib/azerbaijan-phone';
import type { GoalkeeperListing } from '@/lib/types';

export default function GoalkeepersPage() {
  const { user, authLoading, supabaseReady } = useApp();

  const [listings, setListings] = useState<GoalkeeperListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [districtFilter, setDistrictFilter] = useState('all');

  // Register as GK Modal
  const [showRegister, setShowRegister] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [district, setDistrict] = useState('Nərimanov');
  const [price, setPrice] = useState('15');
  const [availableTimes, setAvailableTimes] = useState('19:00 - 23:00');
  const [experience, setExperience] = useState('');
  const [phone, setPhone] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [regLoading, setRegLoading] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [editingListing, setEditingListing] = useState<GoalkeeperListing | null>(null);
  const [listingToDelete, setListingToDelete] = useState<GoalkeeperListing | null>(null);
  const [deletingListingId, setDeletingListingId] = useState<string | null>(null);
  const [listingFeedback, setListingFeedback] = useState<string | null>(null);

  // Book GK Modal
  const [bookingGk, setBookingGk] = useState<GoalkeeperListing | null>(null);
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bookTime, setBookTime] = useState('21:00');
  const [bookPitch, setBookPitch] = useState('Gənclik Arena');
  const [bookNotes, setBookNotes] = useState('');
  const [bookFeedback, setBookFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [bookLoading, setBookLoading] = useState(false);

  const loadListings = async (dist: string) => {
    setLoading(true);
    try {
      const q = dist === 'all' ? '' : `?district=${encodeURIComponent(dist)}`;
      const res = await fetch(`/api/goalkeepers${q}`);
      const data = await res.json();
      setListings(Array.isArray(data.listings) ? data.listings : []);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings(districtFilter);
  }, [districtFilter]);

  const openRegister = async (listing: GoalkeeperListing | null = null) => {
    setEditingListing(listing);
    if (!listing) {
      setDistrict('Nerimanov');
      setPrice('15');
      setAvailableTimes('19:00 - 23:00');
      setExperience('');
    }
    setRegError(null);
    setProfileReady(false);
    setShowRegister(true);
    if (authLoading) return;
    if (!supabaseReady) {
      setRegError('Supabase is not ready.');
      return;
    }
    if (!user) {
      setRegError('Elan paylasmaq ucun evvelce hesabiniza daxil olun.');
      return;
    }

    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      const profile = data.profile;
      if (!response.ok || !profile?.full_name?.trim() || !profile?.phone) {
        setRegError('Elan ucun ad ve telefon nomresini profilinizde tamamlayin.');
        return;
      }
      setDisplayName(profile.full_name.trim());
      setPhone(profile.phone);
      if (listing) {
        setDistrict(listing.district);
        setPrice(String(listing.price_per_match));
        setAvailableTimes(listing.available_times);
        setExperience(listing.experience || '');
      }
      setProfileReady(true);
    } catch {
      setRegError('Could not load profile details. Try again.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (!supabaseReady) {
      setRegError('Supabase açarları (.env.local) əlavə edilməyib.');
      return;
    }
    if (!user) {
      setRegError('Qapıçı kimi qeydiyyatdan keçmək üçün əvvəlcə hesaba daxil olun.');
      return;
    }

    setRegLoading(true);
    try {
      const res = await fetch(editingListing ? `/api/goalkeepers/${editingListing.id}` : '/api/goalkeepers', {
        method: editingListing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName.trim(),
          district,
          price_per_match: Number(price) || 0,
          available_times: availableTimes.trim(),
          experience: experience.trim() || null,
          phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error || 'Xəta baş verdi.');
        return;
      }
      setListings((prev) => editingListing
        ? prev.map((item) => item.id === editingListing.id ? data.listing : item)
        : [data.listing, ...prev]);
      setEditingListing(null);
      setShowRegister(false);
      setDisplayName('');
      setExperience('');
      setPhone('');
    } catch {
      setRegError('Şəbəkə xətası baş verdi.');
    } finally {
      setRegLoading(false);
    }
  };

  const handleDeleteListing = async () => {
    const listing = listingToDelete;
    if (!listing || !user || user.id !== listing.user_id || deletingListingId) return;

    setDeletingListingId(listing.id);
    setListingFeedback(null);
    try {
      const response = await fetch(`/api/goalkeepers/${listing.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) {
        setListingFeedback(data.error || 'Could not delete the listing.');
        return;
      }
      setListings((prev) => prev.filter((item) => item.id !== listing.id));
      setListingToDelete(null);
    } catch {
      setListingFeedback('Could not delete the listing. Try again.');
    } finally {
      setDeletingListingId(null);
    }
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingGk) return;
    setBookFeedback(null);
    if (!user) {
      setBookFeedback({ type: 'error', text: 'Sifariş üçün əvvəlcə hesaba daxil olun.' });
      return;
    }

    setBookLoading(true);
    try {
      const res = await fetch('/api/goalkeepers/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: bookingGk.id,
          match_date: bookDate,
          start_time: bookTime,
          pitch_name: bookPitch.trim(),
          notes: bookNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookFeedback({ type: 'error', text: data.error || 'Sifariş göndərilmədi.' });
        return;
      }
      setBookFeedback({
        type: 'success',
        text: 'Sifarişiniz qapıçıya göndərildi! Bildirişlər bölməsindən izləyə bilərsiniz.',
      });
      setTimeout(() => {
        setBookingGk(null);
        setBookFeedback(null);
        setBookNotes('');
      }, 1100);
    } catch {
      setBookFeedback({ type: 'error', text: 'Şəbəkə xətası baş verdi.' });
    } finally {
      setBookLoading(false);
    }
  };

  return (
    <>
      <Navbar minimal />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-500">
              Qapıçı Bazarı
            </span>
            <h1 className="t-ink mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Etibarlı <span className="editorial-serif t-emerald text-[1.12em]">qapıçı tap</span>
            </h1>
            <p className="t-muted mt-2 max-w-xl text-sm sm:text-base">
              Komandanızda qapıçı çatmırsa buradan sifariş edin və ya özünüz qapıçı kimi qeydiyyatdan keçin.
            </p>
          </div>
          <button
            type="button"
            disabled={authLoading}
            onClick={() => void openRegister()}
            className="btn-fill btn-fill-emerald inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Qapıçı kimi qeydiyyatdan keç</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDistrictFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              districtFilter === 'all'
                ? 'bg-emerald-500 text-white'
                : 't-bg-soft t-border t-muted border hover:border-emerald-500/40'
            }`}
          >
            Bütün rayonlar
          </button>
          {BAKU_DISTRICTS.slice(0, 5).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDistrictFilter(d)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                districtFilter === d
                  ? 'bg-emerald-500 text-white'
                  : 't-bg-soft t-border t-muted border hover:border-emerald-500/40'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Listings Grid */}
        {listingFeedback && (
          <p role="alert" className="mt-4 rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500">
            {listingFeedback}
          </p>
        )}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="surface-card col-span-full rounded-3xl p-10 text-center">
              <p className="t-muted text-sm">Qapıçılar yüklənir...</p>
            </div>
          ) : listings.length === 0 ? (
            <div className="surface-card col-span-full rounded-3xl p-12 text-center">
              <Shield className="mx-auto h-8 w-8 text-emerald-500/60" />
              <p className="t-ink mt-3 text-sm font-bold">Hazırda bu filtr üzrə qapıçı elanı yoxdur</p>
              <p className="t-muted mt-1 text-xs">
                İlk qapıçı kimi qeydiyyatdan keçin və komandalardan dəvət alın.
              </p>
            </div>
          ) : (
            listings.map((gk) => (
              <div key={gk.id} className="surface-card flex flex-col justify-between rounded-3xl p-6">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="t-ink text-lg font-bold">{gk.display_name}</h3>
                      <div className="t-muted mt-1 flex items-center gap-1.5 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{gk.district}</span>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-500">
                      ★ {Number(gk.rating).toFixed(1)}
                    </span>
                  </div>

                  <div className="t-muted mt-3 flex items-center gap-1.5 text-xs">
                    <Clock className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{gk.available_times}</span>
                  </div>

                  {gk.experience && (
                    <p className="t-muted mt-3 text-xs leading-relaxed">{gk.experience}</p>
                  )}
                </div>

                <div className="t-border mt-5 flex items-center justify-between border-t pt-4">
                  <div>
                    <div className="tabular-nums text-base font-extrabold text-emerald-500">
                      {gk.price_per_match} AZN
                    </div>
                    <div className="t-muted text-[11px]">oyun / yerində ödənilir</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {user?.id === gk.user_id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void openRegister(gk)}
                          className="btn-fill btn-fill-emerald rounded-full px-3 py-2 text-xs font-semibold"
                        >
                          Redakte et
                        </button>
                        <button
                          type="button"
                          onClick={() => setListingToDelete(gk)}
                          disabled={deletingListingId === gk.id}
                          aria-label="Elani sil"
                          className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />Sil
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setBookingGk(gk); setBookFeedback(null); }}
                        className="btn-fill btn-fill-emerald rounded-full px-4 py-2 text-xs font-semibold"
                      >
                        Sifaris et
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Register as Goalkeeper Modal */}
      <div
        className={`modal-overlay fixed inset-0 z-[75] items-center justify-center p-4 ${
          showRegister ? 'flex' : 'hidden'
        }`}
      >
        <div className="surface-card relative w-full max-w-md rounded-3xl p-6 sm:p-7">
          <button
            type="button"
            onClick={() => setShowRegister(false)}
            className="t-muted absolute right-4 top-4 rounded-full p-2 hover:bg-emerald-500/10 hover:text-emerald-500"
          >
            ✕
          </button>
          <h3 className="t-ink text-xl font-bold">{editingListing ? "Qapici elanini redakte et" : "Qapici kimi qeydiyyatdan kec"}</h3>
          <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
            <input
              type="text"
              required
              value={displayName}
              readOnly
              placeholder="Ad və soyad"
              className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="t-bg-soft t-border t-ink rounded-xl border px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              >
                {BAKU_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="AZN / oyun"
                className="t-bg-soft t-border t-ink tabular-nums rounded-xl border px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <input
              type="text"
              required
              value={availableTimes}
              onChange={(e) => setAvailableTimes(e.target.value)}
              placeholder="Əlçatan vaxtlar (məs: 19:00 - 23:00)"
              className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="tel"
              required
              value={phone ? `+994 ${formatAzerbaijanPhoneLocal(phone)}` : ''}
              readOnly
              placeholder="Telefon (+994 50 ...)"
              className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <textarea
              rows={2}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Təcrübə haqqında qısa məlumat (istəyə bağlı)"
              className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            {regError && (
              <div className="rounded-xl bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-500">
                {regError}{' '}
                {!user && supabaseReady ? (
                  <Link href="/login?next=/qapicilar" className="underline">Hesaba daxil ol</Link>
                ) : user ? (
                  <Link href="/profile" className="underline">Profile kec</Link>
                ) : null}
              </div>
            )}
            <button
              type="submit"
              disabled={regLoading || !user || !profileReady}
              className="btn-fill btn-fill-emerald w-full rounded-full py-3 text-sm font-semibold"
            >
              {regLoading ? 'Saxlanir...' : editingListing ? 'Deyisiklikleri saxla' : 'Elani paylas'}
            </button>
          </form>
        </div>
      </div>

      {listingToDelete && (
        <div className="modal-overlay fixed inset-0 z-[90] flex items-center justify-center p-4" role="presentation">
          <div className="surface-card w-full max-w-sm rounded-3xl p-6" role="dialog" aria-modal="true" aria-labelledby="deleteGkTitle">
            <h3 id="deleteGkTitle" className="t-ink text-lg font-bold">Qapici elanini sil?</h3>
            <p className="t-muted mt-2 text-sm">Bu elani silsen, ona bagli sifarisler de silinecek.</p>
            {listingFeedback && <p role="alert" className="mt-3 text-sm text-red-500">{listingFeedback}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { setListingToDelete(null); setListingFeedback(null); }} className="t-muted rounded-full px-4 py-2 text-sm">Legv et</button>
              <button type="button" onClick={() => void handleDeleteListing()} disabled={deletingListingId !== null} className="rounded-full bg-red-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                {deletingListingId ? 'Silinir...' : 'Elani sil'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Book Goalkeeper Modal */}
      <div
        className={`modal-overlay fixed inset-0 z-[75] items-center justify-center p-4 ${
          bookingGk ? 'flex' : 'hidden'
        }`}
      >
        <div className="surface-card relative w-full max-w-md rounded-3xl p-6 sm:p-7">
          <button
            type="button"
            onClick={() => setBookingGk(null)}
            className="t-muted absolute right-4 top-4 rounded-full p-2 hover:bg-emerald-500/10 hover:text-emerald-500"
          >
            ✕
          </button>
          <h3 className="t-ink text-xl font-bold">Qapici sifaris et: {bookingGk?.display_name}</h3>
          <form onSubmit={handleBookSubmit} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
                className="t-bg-soft t-border t-ink rounded-xl border px-3 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                value={bookTime}
                onChange={(e) => setBookTime(e.target.value)}
                placeholder="21:00"
                className="t-bg-soft t-border t-ink tabular-nums rounded-xl border px-3 py-2.5 text-sm"
              />
            </div>
            <input
              type="text"
              required
              value={bookPitch}
              onChange={(e) => setBookPitch(e.target.value)}
              placeholder="Meydança adı"
              className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              value={bookNotes}
              onChange={(e) => setBookNotes(e.target.value)}
              placeholder="Əlavə qeyd"
              className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 text-sm"
            />
            {bookFeedback && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  bookFeedback.type === 'success'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-red-500/15 text-red-500'
                }`}
              >
                {bookFeedback.text}
              </div>
            )}
            <button
              type="submit"
              disabled={bookLoading}
              className="btn-fill btn-fill-emerald w-full rounded-full py-3 text-sm font-semibold"
            >
              {bookLoading ? 'Göndərilir...' : 'Sifarişi təsdiqlə'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
