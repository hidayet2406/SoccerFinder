'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ADMIN_I18N } from '@/lib/admin-i18n';
import { useAdmin, useAdminResource } from '@/components/admin/AdminContext';
import {
  AccordionItem,
  EmptyState,
  ErrorState,
  SpringSwitch,
  TableSkeleton,
  useScrollReveal,
} from '@/components/admin/AdminUI';

export default function AdminSettingsPage() {
  useScrollReveal();
  const { lang } = useApp();
  const { viewState, pushToast } = useAdmin();
  const ad = ADMIN_I18N[lang];
  const settingsResource = useAdminResource<Record<string, unknown>>('settings', {});

  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerText, setBannerText] = useState(
    'Qış mövsümü qapalı meydançalarda erkən rezervasiya açıqdır.'
  );
  const [maskDefault, setMaskDefault] = useState(true);
  const [autoFlagLowRating, setAutoFlagLowRating] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const value = settingsResource.items;
    if (typeof value.bannerEnabled === 'boolean') setBannerEnabled(value.bannerEnabled);
    if (typeof value.bannerText === 'string') setBannerText(value.bannerText);
    if (typeof value.maskDefault === 'boolean') setMaskDefault(value.maskDefault);
    if (typeof value.autoFlagLowRating === 'boolean') setAutoFlagLowRating(value.autoFlagLowRating);
  }, [settingsResource.items]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bannerEnabled, bannerText, maskDefault, autoFlagLowRating }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Ayarlar saxlanmadı.');
      pushToast({
        type: 'success',
        title: ad.common.actionSuccess,
        description: 'Sistem parametrləri yadda saxlanıldı.',
      });
    } catch (error) {
      pushToast({ type: 'error', title: 'Xəta', description: error instanceof Error ? error.message : 'Ayarlar saxlanmadı.' });
    } finally { setSaving(false); }
  };

  if (settingsResource.loading) return <TableSkeleton rows={4} />;
  if (settingsResource.error) return <ErrorState onRetry={settingsResource.reload} message={settingsResource.error} />;
  if (viewState === 'empty') return <EmptyState hasFilters={false} />;

  return (
    <div className="space-y-6">
      <div className="admin-reveal space-y-3">
        <AccordionItem
          defaultOpen
          title="Tətbiq Duyuru Zolağı"
          subtitle="Əsas SoccerFinder ekranında görünəcək qlobal məlumatlandırma mesajı"
        >
          <div className="space-y-4">
            <SpringSwitch
              checked={bannerEnabled}
              onChange={setBannerEnabled}
              label="Duyuru zolağını aktiv et"
            />
            <div>
              <label className="t-muted block text-xs font-semibold">Duyuru mətni</label>
              <textarea
                rows={2}
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                className="admin-input mt-1.5 w-full rounded-2xl px-3.5 py-2.5 text-sm"
              />
            </div>
            {bannerEnabled && (
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-600">
                Önizləmə: {bannerText}
              </div>
            )}
          </div>
        </AccordionItem>

        <AccordionItem
          defaultOpen
          title="Varsayılan Moderasiya Seçimləri"
          subtitle="Telefon gizliliyi, şikayət həddi və audit tələbləri"
        >
          <div className="space-y-4">
            <SpringSwitch
              checked={maskDefault}
              onChange={setMaskDefault}
              label="Cədvəllərdə telefon nömrələrini varsayılan olaraq maskala"
            />
            <SpringSwitch
              checked={autoFlagLowRating}
              onChange={setAutoFlagLowRating}
              label="1★ qiymətləndirmələri avtomatik incələmə növbəsinə əlavə et"
            />
          </div>
        </AccordionItem>

        {/* FR-SET-02 Security Boundary Card */}
        <div className="surface-card flex items-start gap-3.5 rounded-3xl p-5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="t-ink text-sm font-bold">Təhlükəsizlik Parametrləri (Yalnız Server Mühiti)</h3>
            <p className="t-muted mt-1 text-xs leading-relaxed">
              Admin giriş məlumatları, parol hash-i, sessiya imza açarı və Supabase servis açarları yalnız server mühit dəyişənlərində saxlanılır və bu paneldə göstərilmir və ya redaktə edilmir.
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="btn-fill btn-fill-emerald inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold sm:text-sm"
        >
          {saving && (
            <span className="spinner-ring h-4 w-4 rounded-full border-2 border-white/30 border-t-white" />
          )}
          <span>{ad.common.save}</span>
        </button>
      </div>
    </div>
  );
}
