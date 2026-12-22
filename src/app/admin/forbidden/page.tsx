'use client';

import React from 'react';
import Link from 'next/link';
import { Home, ShieldOff } from 'lucide-react';
import { SoccerFinderBrand } from '@/components/admin/AdminUI';

export default function AdminForbiddenPage() {
  return (
    <div className="hero-atmosphere flex min-h-screen items-center justify-center px-4 py-10">
      <div className="surface-card w-full max-w-md rounded-3xl p-8 text-center">
        <div className="flex justify-center">
          <SoccerFinderBrand badge="403" />
        </div>
        <span className="mx-auto mt-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500">
          <ShieldOff className="h-7 w-7" />
        </span>
        <h1 className="t-ink mt-5 text-2xl font-extrabold tracking-tight">Giriş icazəsi yoxdur</h1>
        <p className="t-muted mt-2 text-sm leading-relaxed">
          Bu bölmə yalnız səlahiyyətli SoccerFinder idarəçi sessiyası üçün açıqdır.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="btn-fill btn-fill-ink inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <Home className="h-4 w-4" />
            <span>Əsas tətbiqə qayıt</span>
          </Link>
          <Link
            href="/admin/login"
            className="surface-card t-ink inline-flex items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold hover:border-emerald-500/40"
          >
            İdarəçi girişi
          </Link>
        </div>
      </div>
    </div>
  );
}
