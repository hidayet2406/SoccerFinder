'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { getSiteUrl } from '@/lib/site-url';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isSupabaseConfigured()) {
      setError('Supabase açarları (.env.local) hələ əlavə edilməyib.');
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteUrl(window.location.origin)}/auth/callback?next=/profile`,
    });
    setLoading(false);

    if (resetErr) {
      setError(resetErr.message);
      return;
    }

    setSuccess('Parol yeniləmə linki email ünvanınıza göndərildi.');
  };

  return (
    <>
      <Navbar minimal />
      <main className="hero-atmosphere flex min-h-[calc(100vh-65px)] items-center justify-center px-4 py-14">
        <div className="surface-card w-full max-w-md rounded-3xl p-7 sm:p-8">
          <span className="inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
            Parol Bərpası
          </span>
          <h1 className="t-ink mt-3 text-2xl font-extrabold tracking-tight">
            Parolu <span className="editorial-serif t-emerald text-[1.12em]">yenilə.</span>
          </h1>
          <p className="t-muted mt-1.5 text-sm">
            Qeydiyyatdan keçdiyiniz email ünvanını yazın, sizə bərpa linki göndərək.
          </p>

          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="resetEmail" className="t-muted block text-xs font-semibold uppercase tracking-wider">
                Email
              </label>
              <input
                id="resetEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="adiniz@mail.com"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-500">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-500">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-fill btn-fill-emerald flex w-full items-center justify-center rounded-full py-3 text-sm font-semibold"
            >
              {loading ? 'Göndərilir...' : 'Bərpa linkini göndər'}
            </button>
          </form>

          <p className="t-muted mt-6 text-center text-xs">
            <Link href="/login" className="font-bold text-emerald-500 hover:underline">
              ← Giriş səhifəsinə qayıt
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
