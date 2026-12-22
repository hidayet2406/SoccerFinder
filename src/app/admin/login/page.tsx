'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { SoccerFinderBrand } from '@/components/admin/AdminUI';

export default function AdminLoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'loading') return;
    setErrorMsg(null);
    setStatus('loading');
    try {
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Admin girişi alınmadı.');
      setStatus('success');
      router.replace('/admin');
      router.refresh();
    } catch (error) {
      setStatus('error');
      setErrorMsg(error instanceof Error ? error.message : 'Giriş alınmadı. Yenidən yoxlayın.');
    }
  };

  return (
    <div className="hero-atmosphere flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="t-muted inline-flex items-center gap-1.5 text-xs font-semibold transition hover:text-emerald-500"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>SoccerFinder</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle-btn"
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

      <div className="surface-card w-full max-w-md rounded-3xl p-7 sm:p-8">
        <div className="flex items-center justify-between">
          <SoccerFinderBrand badge="İdarəetmə" />
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <Lock className="h-4 w-4" />
          </span>
        </div>

        <h1 className="t-ink mt-6 text-2xl font-extrabold tracking-tight">
          İdarəçi <span className="editorial-serif t-emerald text-[1.15em]">girişi</span>
        </h1>
        <p className="t-muted mt-1 text-xs leading-relaxed">
          Giriş məlumatları serverdəki mühit dəyişənləri ilə yoxlanılır.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-username" className="t-muted block text-xs font-semibold">
              İstifadəçi adı
            </label>
            <input
              id="admin-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="admin-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="t-muted block text-xs font-semibold">
              Şifrə
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="admin-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-500">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={status === 'loading' || status === 'success'}
            className="btn-fill btn-fill-emerald flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
          >
            {status === 'loading' && (
              <span className="spinner-ring h-4 w-4 rounded-full border-2 border-white/30 border-t-white" />
            )}
            {status === 'success' && (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path className="check-path" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
            <span>{status === 'success' ? 'Giriş təsdiqləndi' : 'Daxil ol'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
