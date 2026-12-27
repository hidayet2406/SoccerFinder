'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { createClient } from '@/lib/supabase/client';
import { canonicalizeAzerbaijanPhone, formatAzerbaijanPhoneLocal, getAzerbaijanPhoneDigits } from '@/lib/azerbaijan-phone';

export default function CompleteProfilePage() {
  const router = useRouter();
  const { user, authLoading, lang } = useApp();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const copy = lang === 'en'
    ? { title: 'Complete your profile', intro: 'Add your name, phone number, and a password for email sign-in.', name: 'Full name', phone: 'Phone number', password: 'Password', confirmPassword: 'Confirm password', show: 'Show password', hide: 'Hide password', mismatch: 'Passwords do not match.', minPassword: 'Password must be at least 6 characters.', save: 'Save and continue', saving: 'Saving…', error: 'Could not save your profile.' }
    : lang === 'ru'
      ? { title: 'Заполните профиль', intro: 'Укажите имя, номер телефона и пароль для входа по email.', name: 'Имя и фамилия', phone: 'Номер телефона', password: 'Пароль', confirmPassword: 'Повторите пароль', show: 'Показать пароль', hide: 'Скрыть пароль', mismatch: 'Пароли не совпадают.', minPassword: 'Пароль должен содержать минимум 6 символов.', save: 'Сохранить и продолжить', saving: 'Сохраняем…', error: 'Не удалось сохранить профиль.' }
      : { title: 'Profilinizi tamamlayın', intro: 'Adınızı, telefon nömrənizi və email ilə giriş üçün parol yaradın.', name: 'Ad və soyad', phone: 'Telefon nömrəsi', password: 'Parol', confirmPassword: 'Parolu təkrar yazın', show: 'Parolu göstər', hide: 'Parolu gizlət', mismatch: 'Parollar uyğun gəlmir.', minPassword: 'Parol ən azı 6 simvol olmalıdır.', save: 'Yadda saxla və davam et', saving: 'Saxlanılır…', error: 'Profil yadda saxlanmadı.' };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(copy.error);
      setLoading(false);
      return;
    }

    const loadProfile = async () => {
      const metadataName = [user.user_metadata?.full_name, user.user_metadata?.name]
        .find((value): value is string => typeof value === 'string' && value.trim().length > 0) ?? '';
      setFullName(metadataName);
      try {
        const { data, error: profileError } = await supabase
          .from('profiles')
          .select('full_name, phone')
          .eq('id', user.id)
          .maybeSingle();
        if (profileError) {
          setError(profileError.message);
          return;
        }
        const savedName = data?.full_name?.trim() || metadataName;
        setFullName(savedName);
        const savedPhone = canonicalizeAzerbaijanPhone(data?.phone || '')
          ? getAzerbaijanPhoneDigits(data?.phone || '')
          : '';
        setPhone(savedPhone);
        const hasGoogleIdentity = user.identities?.some((identity) => identity.provider === 'google') ?? false;
        const hasEmailIdentity = user.identities?.some((identity) => identity.provider === 'email') ?? false;
        if (savedName && savedPhone.length === 9 && (!hasGoogleIdentity || hasEmailIdentity)) router.replace('/');
      } catch {
        setError(copy.error);
      } finally {
        setLoading(false);
      }
    };
    void loadProfile();
  }, [authLoading, user, router, copy.error]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(copy.minPassword);
      return;
    }
    if (password !== confirmPassword) {
      setError(copy.mismatch);
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError(copy.error);
      return;
    }
    setSaving(true);
    try {
      const { error: passwordError } = await supabase.auth.updateUser({ password });
      if (passwordError) {
        setError(passwordError.message);
        return;
      }
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName.trim(), phone: `+994${phone}`, district: 'Nərimanov', position: 'MID' }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || copy.error);
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setError(copy.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar minimal />
      <main className="hero-atmosphere flex min-h-[calc(100vh-65px)] items-center justify-center px-4 py-14">
        <form onSubmit={handleSubmit} className="surface-card w-full max-w-md space-y-5 rounded-3xl p-7 sm:p-8">
          <div>
            <h1 className="t-ink text-2xl font-extrabold">{copy.title}</h1>
            <p className="t-muted mt-2 text-sm">{copy.intro}</p>
          </div>
          <label className="t-muted block text-sm font-semibold">
            {copy.name}
            <input required minLength={2} maxLength={80} value={fullName} onChange={(event) => setFullName(event.target.value)} className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3 py-2.5" />
          </label>
          <label className="t-muted block text-sm font-semibold">
            {copy.phone}
            <div className="t-bg-soft t-border t-ink mt-1.5 flex w-full items-center rounded-xl border">
              <span className="t-muted border-r px-3 py-2.5">+994</span>
              <input
                required
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={12}
                pattern="[0-9]{2} [0-9]{3} [0-9]{2} [0-9]{2}"
                value={formatAzerbaijanPhoneLocal(phone)}
                onChange={(event) => setPhone(getAzerbaijanPhoneDigits(event.target.value).slice(0, 9))}
                placeholder="10 111 11 11"
                className="t-ink min-w-0 flex-1 bg-transparent px-3 py-2.5 outline-none"
              />
            </div>
          </label>
          <label htmlFor="profilePassword" className="t-muted block text-sm font-semibold">
            {copy.password}
            <span className="relative mt-1.5 block">
              <input
                id="profilePassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="t-bg-soft t-border t-ink w-full rounded-xl border px-3 py-2.5 pr-11"
              />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? copy.hide : copy.show} title={showPassword ? copy.hide : copy.show} className="t-muted absolute inset-y-0 right-0 inline-flex items-center px-3">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </label>
          <label htmlFor="confirmProfilePassword" className="t-muted block text-sm font-semibold">
            {copy.confirmPassword}
            <span className="relative mt-1.5 block">
              <input
                id="confirmProfilePassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="t-bg-soft t-border t-ink w-full rounded-xl border px-3 py-2.5 pr-11"
              />
              <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? copy.hide : copy.show} title={showConfirmPassword ? copy.hide : copy.show} className="t-muted absolute inset-y-0 right-0 inline-flex items-center px-3">
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500">{error}</p>}
          <button disabled={loading || saving || !user} className="btn-fill btn-fill-emerald w-full rounded-full py-3 text-sm font-semibold">
            {saving ? copy.saving : copy.save}
          </button>
        </form>
      </main>
    </>
  );
}
