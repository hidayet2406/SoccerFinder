'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { BAKU_DISTRICTS } from '@/lib/seed-data';
import { getSiteUrl } from '@/lib/site-url';

export default function RegisterPage() {
  const router = useRouter();
  const { lang } = useApp();
  const copy = lang === 'en'
    ? { badge: 'New account', title: 'Join the community.', intro: 'Sign up for free, join games, and book pitches.', name: 'Full name', district: 'District', email: 'Email', password: 'Password', min: 'At least 6 characters', submit: 'Create account', loading: 'Creating account…', have: 'Already have an account?', login: 'Sign in', success: 'Registration successful! Check your email and click the confirmation link.', short: 'Password must be at least 6 characters.' }
    : lang === 'ru'
      ? { badge: 'Новый аккаунт', title: 'Присоединяйтесь.', intro: 'Зарегистрируйтесь бесплатно, находите игры и бронируйте поля.', name: 'Имя и фамилия', district: 'Район', email: 'Эл. почта', password: 'Пароль', min: 'Не менее 6 символов', submit: 'Создать аккаунт', loading: 'Создаём аккаунт…', have: 'Уже есть аккаунт?', login: 'Войти', success: 'Регистрация прошла успешно! Проверьте почту и перейдите по ссылке подтверждения.', short: 'Пароль должен содержать не менее 6 символов.' }
      : { badge: 'Yeni Hesab', title: 'İcmaya qoşulun.', intro: 'Pulsuz qeydiyyatdan keçin, təcili oyunlara qoşulun və meydança rezerv edin.', name: 'Ad və soyad', district: 'Rayon', email: 'Email', password: 'Parol', min: 'Ən az 6 simvol', submit: 'Qeydiyyatdan keç', loading: 'Hesab yaradılır…', have: 'Artıq hesabınız var?', login: 'Daxil ol', success: 'Qeydiyyat uğurludur! Email ünvanınıza göndərilən təsdiq linkinə klikləyin.', short: 'Parol ən azı 6 simvoldan ibarət olmalıdır.' };
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Nərimanov');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!configured) {
      setError('Supabase açarları (.env.local) hələ əlavə edilməyib.');
      return;
    }

    if (password.length < 6) {
      setError(copy.short);
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim(), district },
        emailRedirectTo: `${getSiteUrl(window.location.origin)}/auth/callback`,
      },
    });
    setLoading(false);

    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    if (data.session) {
      router.push('/complete-profile');
      router.refresh();
    } else {
      setSuccess(
        copy.success
      );
    }
  };

  return (
    <>
      <Navbar minimal />
      <main className="hero-atmosphere flex min-h-[calc(100vh-65px)] items-center justify-center px-4 py-14">
        <div className="surface-card w-full max-w-md rounded-3xl p-7 sm:p-8">
          <span className="inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-500">
            {copy.badge}
          </span>
          <h1 className="t-ink mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {copy.title}
          </h1>
          <p className="t-muted mt-1.5 text-sm">
            {copy.intro}
          </p>

          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div>
              <label htmlFor="regName" className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {copy.name}
              </label>
              <input
                id="regName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Elvin Məmmədov"
              />
            </div>

            <div>
              <label htmlFor="regDistrict" className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {copy.district}
              </label>
              <select
                id="regDistrict"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              >
                {BAKU_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="regEmail" className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {copy.email}
              </label>
              <input
                id="regEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="adiniz@mail.com"
              />
            </div>

            <div>
              <label htmlFor="regPassword" className="t-muted block text-xs font-semibold uppercase tracking-wider">
                {copy.password}
              </label>
              <input
                id="regPassword"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder={copy.min}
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
              {loading ? copy.loading : copy.submit}
            </button>
          </form>

          <p className="t-muted mt-6 text-center text-xs">
            {copy.have}{' '}
            <Link href="/login" className="font-bold text-emerald-500 hover:underline">
              {copy.login}
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
