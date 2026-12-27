'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/AppProviders';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function RegisterPage() {
  const router = useRouter();
  const { lang } = useApp();
  const copy = lang === 'en'
    ? {
        badge: 'New account', title: 'Join the community.', intro: 'Enter your email and we will send you a 6-digit verification code.',
        email: 'Email', send: 'Send verification code', sending: 'Sending code…', codeTitle: 'Check your email',
        codeIntro: 'Enter the 6-digit code sent to', code: '6-digit code', verify: 'Verify email', verifying: 'Verifying…',
        resend: 'Resend code', changeEmail: 'Use a different email', have: 'Already have an account?', login: 'Sign in',
        sentAgain: 'A new verification code was sent.', missingConfig: 'Supabase is not configured.',
        sendFailed: 'Could not send the verification code. Try again.', verifyFailed: 'Could not verify the code. Try again.',
      }
    : lang === 'ru'
      ? {
          badge: 'Новый аккаунт', title: 'Присоединяйтесь.', intro: 'Введите email, чтобы получить 6-значный код подтверждения.',
          email: 'Эл. почта', send: 'Отправить код', sending: 'Отправляем код…', codeTitle: 'Проверьте почту',
          codeIntro: 'Введите 6-значный код, отправленный на', code: '6-значный код', verify: 'Подтвердить email', verifying: 'Проверяем…',
          resend: 'Отправить код повторно', changeEmail: 'Указать другой email', have: 'Уже есть аккаунт?', login: 'Войти',
          sentAgain: 'Новый код отправлен.', missingConfig: 'Supabase не настроен.',
          sendFailed: 'Не удалось отправить код. Попробуйте ещё раз.', verifyFailed: 'Не удалось проверить код. Попробуйте ещё раз.',
        }
      : {
          badge: 'Yeni hesab', title: 'İcmaya qoşulun.', intro: 'Email ünvanınızı yazın, sizə 6 rəqəmli təsdiq kodu göndərək.',
          email: 'Email', send: 'Təsdiq kodu göndər', sending: 'Kod göndərilir…', codeTitle: 'Emailinizi yoxlayın',
          codeIntro: 'Bu ünvana göndərilən 6 rəqəmli kodu daxil edin:', code: '6 rəqəmli kod', verify: 'Emaili təsdiqlə', verifying: 'Yoxlanılır…',
          resend: 'Kodu yenidən göndər', changeEmail: 'Başqa email yaz', have: 'Artıq hesabınız var?', login: 'Daxil ol',
          sentAgain: 'Yeni təsdiq kodu göndərildi.', missingConfig: 'Supabase sazlanmayıb.',
          sendFailed: 'Kod göndərilmədi. Yenidən cəhd edin.', verifyFailed: 'Kod təsdiqlənmədi. Yenidən cəhd edin.',
        };

  const [email, setEmail] = useState('');
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState('');
  const configured = isSupabaseConfigured();

  const sendCode = async (targetEmail: string, isResend = false) => {
    setError(null);
    setResendMessage('');
    if (!configured) {
      setError(copy.missingConfig);
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError(copy.missingConfig);
      return;
    }

    setLoading(true);
    try {
      const normalizedEmail = targetEmail.trim().toLowerCase();
      const { error: sendError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: { shouldCreateUser: true },
      });
      if (sendError) {
        setError(sendError.message);
        return;
      }
      setEmail(normalizedEmail);
      setCode('');
      if (isResend) setResendMessage(copy.sentAgain);
      else setSentEmail(normalizedEmail);
    } catch {
      setError(copy.sendFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = (event: React.FormEvent) => {
    event.preventDefault();
    void sendCode(email);
  };

  const handleVerifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!sentEmail || code.length !== 6) return;
    setError(null);
    const supabase = createClient();
    if (!supabase) {
      setError(copy.missingConfig);
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({ email: sentEmail, token: code, type: 'email' });
      if (verifyError) {
        setError(verifyError.message);
        return;
      }
      router.push('/complete-profile-password');
      router.refresh();
    } catch {
      setError(copy.verifyFailed);
    } finally {
      setLoading(false);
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
            {sentEmail ? copy.codeTitle : copy.title}
          </h1>
          <p className="t-muted mt-1.5 text-sm">
            {sentEmail ? <>{copy.codeIntro} <strong className="t-ink">{sentEmail}</strong></> : copy.intro}
          </p>

          {!sentEmail ? (
            <form onSubmit={handleSendCode} className="mt-6 space-y-4">
              <div>
                <label htmlFor="regEmail" className="t-muted block text-xs font-semibold uppercase tracking-wider">{copy.email}</label>
                <input
                  id="regEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  placeholder="adiniz@mail.com"
                />
              </div>
              {error && <div role="alert" className="rounded-xl bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-500">{error}</div>}
              <button type="submit" disabled={loading} className="btn-fill btn-fill-emerald flex w-full items-center justify-center rounded-full py-3 text-sm font-semibold disabled:opacity-60">
                {loading ? copy.sending : copy.send}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
              <div>
                <label htmlFor="emailCode" className="t-muted block text-xs font-semibold uppercase tracking-wider">{copy.code}</label>
                <input
                  id="emailCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="t-bg-soft t-border t-ink mt-1.5 w-full rounded-xl border px-3.5 py-3 text-center text-xl font-bold tracking-[0.45em] focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  placeholder="000000"
                />
              </div>
              {error && <div role="alert" className="rounded-xl bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-500">{error}</div>}
              {resendMessage && <div role="status" className="rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-600">{resendMessage}</div>}
              <button type="submit" disabled={loading || code.length !== 6} className="btn-fill btn-fill-emerald flex w-full items-center justify-center rounded-full py-3 text-sm font-semibold disabled:opacity-60">
                {loading ? copy.verifying : copy.verify}
              </button>
              <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                <button type="button" disabled={loading} onClick={() => void sendCode(sentEmail, true)} className="text-emerald-600 hover:underline disabled:opacity-60">{copy.resend}</button>
                <button type="button" disabled={loading} onClick={() => { setSentEmail(null); setCode(''); setError(null); setResendMessage(''); }} className="t-muted hover:underline disabled:opacity-60">{copy.changeEmail}</button>
              </div>
            </form>
          )}

          <p className="t-muted mt-6 text-center text-xs">
            {copy.have}{' '}
            <Link href="/login" className="font-bold text-emerald-500 hover:underline">{copy.login}</Link>
          </p>
        </div>
      </main>
    </>
  );
}
