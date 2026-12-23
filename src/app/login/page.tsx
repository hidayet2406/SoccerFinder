'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { getSiteUrl } from '@/lib/site-url';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get('next');
  const nextUrl = requestedNext?.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\')
    ? requestedNext
    : '/complete-profile';
  const { lang } = useApp();
  const copy = lang === 'en'
    ? { account: 'SoccerFinder account', welcome: 'Welcome back.', intro: 'Sign in to create matches, join games, and book pitches.', email: 'Email', password: 'Password', forgot: 'Forgot password?', submit: 'Sign in', loading: 'Signing in…', or: 'or', google: 'Continue with Google', noAccount: 'New to SoccerFinder?', register: 'Create an account', callback: 'Google sign-in could not be completed. Check the Supabase Google provider and callback URL settings, then try again.' }
    : lang === 'ru'
      ? { account: 'Аккаунт SoccerFinder', welcome: 'С возвращением.', intro: 'Войдите, чтобы создавать матчи, присоединяться к играм и бронировать поля.', email: 'Эл. почта', password: 'Пароль', forgot: 'Забыли пароль?', submit: 'Войти', loading: 'Входим…', or: 'или', google: 'Продолжить с Google', noAccount: 'Ещё нет аккаунта?', register: 'Зарегистрироваться', callback: 'Не удалось завершить вход через Google. Проверьте настройки провайдера Google и callback URL в Supabase.' }
      : { account: 'SoccerFinder Hesab', welcome: 'Xoş gəlmisiniz.', intro: 'Oyun yaratmaq, qoşulmaq və meydança rezerv etmək üçün daxil olun.', email: 'Email', password: 'Parol', forgot: 'Parolu unutdum?', submit: 'Daxil ol', loading: 'Daxil olunur…', or: 'və ya', google: 'Google ilə daxil ol', noAccount: 'Hesabınız yoxdur?', register: 'Qeydiyyatdan keç', callback: 'Google girişi tamamlanmadı. Supabase-də Google provider və callback URL parametrlərini yoxlayıb yenidən cəhd edin.' };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    const providerError = searchParams.get('error');
    if (providerError) setError(copy.callback);
  }, [searchParams, copy.callback]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError('Supabase açarları (.env.local) hələ əlavə edilməyib. DEPLOY.md faylına baxın.');
      return;
    }
    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (authErr) {
      setError('Email və ya parol yanlışdır.');
      return;
    }
    router.push(nextUrl.startsWith('/') ? nextUrl : '/profile');
    router.refresh();
  };

  const handleGoogle = async () => {
    setError(null);
    if (!configured) {
      setError('Google ilə giriş üçün əvvəlcə Supabase açarlarını quraşdırın.');
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    const redirectTo = `${getSiteUrl(window.location.origin)}/auth/callback?next=${encodeURIComponent(nextUrl)}`;
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (oauthErr) {
      const message = oauthErr.message.toLowerCase();
      setError(
        message.includes('provider') && (message.includes('not enabled') || message.includes('unsupported'))
          ? 'Google girişi Supabase-də aktiv deyil. Authentication → Providers → Google bölməsində provider-i aktiv edin, Google Client ID və Client Secret-i yazıb Save edin.'
          : `Google ilə giriş alınmadı: ${oauthErr.message}`
      );
    }
  };

  return (
    <main className="hero-atmosphere flex min-h-[calc(100vh-65px)] items-center justify-center px-4 py-14">
      <div className="surface-card w-full max-w-md rounded-3xl p-7 sm:p-8">
        <span className="inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
          {copy.account}
        </span>
        <h1 className="t-ink mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {copy.welcome}
        </h1>
        <p className="t-muted mt-1.5 text-sm">
          {copy.intro}
        </p>

        {!configured && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
            Hazırda Supabase qoşulmayıb (`.env.local` boşdur). Quraşdırma addımları üçün{' '}
            <strong>DEPLOY.md</strong> faylına baxın.
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="loginEmail" className="t-muted block text-xs font-semibold uppercase tracking-wider">
              {copy.email}
            </label>
            <input
              id="loginEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              placeholder="adiniz@mail.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="loginPassword" className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {copy.password}
              </label>
              <Link href="/forgot-password" className="text-xs font-semibold text-emerald-500 hover:underline">
                {copy.forgot}
              </Link>
            </div>
            <span className="relative mt-1.5 block">
              <input
                id="loginPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="t-bg-soft t-border t-ink w-full rounded-xl border px-3.5 py-2.5 pr-11 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? (lang === 'en' ? 'Hide password' : lang === 'ru' ? 'Скрыть пароль' : 'Parolu gizlət') : (lang === 'en' ? 'Show password' : lang === 'ru' ? 'Показать пароль' : 'Parolu göstər')}
                title={showPassword ? (lang === 'en' ? 'Hide password' : lang === 'ru' ? 'Скрыть пароль' : 'Parolu gizlət') : (lang === 'en' ? 'Show password' : lang === 'ru' ? 'Показать пароль' : 'Parolu göstər')}
                className="t-muted absolute inset-y-0 right-0 inline-flex items-center px-3"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-fill btn-fill-emerald flex w-full items-center justify-center rounded-full py-3 text-sm font-semibold"
          >
            {loading ? copy.loading : copy.submit}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="t-border h-px flex-1 border-t" />
          <span className="t-muted text-xs font-medium">{copy.or}</span>
          <div className="t-border h-px flex-1 border-t" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="t-bg-soft t-border t-ink flex w-full items-center justify-center gap-2.5 rounded-full border py-2.5 text-sm font-semibold transition hover:border-emerald-500/40"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
          </svg>
          <span>{copy.google}</span>
        </button>

        <p className="t-muted mt-6 text-center text-xs">
          {copy.noAccount}{' '}
          <Link href="/register" className="font-bold text-emerald-500 hover:underline">
            {copy.register}
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <>
      <Navbar minimal />
      <Suspense fallback={<div className="p-16 text-center text-sm">Yüklənir...</div>}>
        <LoginForm />
      </Suspense>
    </>
  );
}
