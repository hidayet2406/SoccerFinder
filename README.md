# SoccerFinder — Bakıda Mini-Futbol Platforması

Azərbaycanda halı saha (mini-futbol) oyunçularını, kapitanları və qapıçıları birləşdirən müasir veb platforma.

> **Qeyd:** Hazırda onlayn ödəniş sistemi və cüzdan (wallet) yoxdur. Qiymətlər yalnız məlumat üçündür və ödəniş meydançada yerində edilir.

## Əsas Funksiyalar

- **Təcili oyunçu tapmaq:** Bakıda bu axşam və sabah keçirilən açıq mini-futbol oyunları (`5v5`, `6v6`, `7v7`), format filtri və "Yalnız təcili" keçidi.
- **Oyun yarat və qoşul:** `+ Yarat` modalı ilə yeni elan paylaşma və `Kadroya qoşul` modalı ilə mövqe seçərək sorğu göndərmə.
- **Meydança rezervasiyası (`/rezervasiya`):** Meydança → tarix → canlı boş/dolu saat → oyunçu sayı → təsdiq. Eyni slotda ikiqat rezervasiya verilənlər bazası səviyyəsində bloklanır.
- **Qapıçı bazarı (`/qapicilar`):** Qapıçı kimi qeydiyyatdan keçmək, rayon üzrə filtrləmək və qapıçı sifariş etmək.
- **İstifadəçi hesabı və profil (`/login`, `/register`, `/forgot-password`, `/profile`):** Email+parol və Google OAuth ilə giriş, gələn sorğuları qəbul/rədd etmək, rezervasiyaları ləğv etmək, profili redaktə etmək.
- **Canlı bildirişlər:** Supabase Realtime ilə yeni qoşulma sorğusu, qəbul/rədd və rezervasiya bildirişləri.
- **Çoxdillilik və tema:** Tam AZ / EN / RU dil dəstəyi və Light / Dark tema keçidi.

## Texnologiyalar

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v3, GSAP + ScrollTrigger
- **Backend / DB:** Supabase (PostgreSQL, Auth, Row Level Security, Realtime)
- **Validasiya & Təhlükəsizlik:** Zod server-side validasiya, API rate limiting, security headers, RLS
- **Deploy:** Vercel

## Layihə Strukturu

```text
soccerfinder/
├── supabase/
│   ├── migrations/
│   │   ├── 20261219000001_initial_schema.sql   # Cədvəllər, indekslər, unikal məhdudiyyətlər
│   │   └── 20261219000002_rls_and_functions.sql # RLS qaydaları, trigger-lər, Realtime
│   └── seed.sql                                # Bakı meydançaları və 6 nümunə oyun
├── src/
│   ├── app/
│   │   ├── page.tsx                            # Əsas landing səhifəsi (dondurulmuş dizayn)
│   │   ├── layout.tsx                          # Google Fonts + AppProviders
│   │   ├── globals.css                         # Dizayn token-ları və animasiya stilləri
│   │   ├── login/page.tsx                      # Giriş (email+parol və Google)
│   │   ├── register/page.tsx                   # Qeydiyyat
│   │   ├── forgot-password/page.tsx            # Parol bərpası
│   │   ├── auth/callback/route.ts              # OAuth və email təsdiq callback
│   │   ├── rezervasiya/page.tsx                # Meydança rezervasiyası
│   │   ├── qapicilar/page.tsx                  # Qapıçı bazarı
│   │   ├── profile/page.tsx                    # Şəxsi kabinet
│   │   └── api/                                # Validasiyalı API endpoint-lər
│   ├── components/
│   │   ├── AppProviders.tsx                    # Tema, dil, auth və Realtime bildirişlər
│   │   ├── Navbar.tsx                          # Morphing mega menyu + bildirişlər
│   │   ├── HeroCanvas.tsx                      # Animasiyalı meydança + top canvas
│   │   └── LandingPageClient.tsx               # Landing səhifəsi və modallar
│   ├── lib/
│   │   ├── i18n.ts                             # AZ / EN / RU lüğətləri
│   │   ├── types.ts                            # TypeScript tipləri
│   │   ├── seed-data.ts                        # Fallback nümunə məlumatları
│   │   ├── data.ts                             # Server-side Supabase data loader
│   │   ├── validators.ts                       # Zod validasiya sxemləri
│   │   ├── rate-limit.ts                       # Server-side rate limiter
│   │   └── supabase/                           # Browser, Server və Middleware client-ləri
│   └── middleware.ts                           # Qorunan səhifələr (/profile)
├── .env.example
├── DEPLOY.md                                   # İlk dəfə deploy edənlər üçün ətraflı bələdçi
└── README.md
```

## Lokal İşə Salmaq

1. Paketləri quraşdırın:
   ```bash
   npm install
   ```
2. `.env.example` faylını `.env.local` adı ilə kopyalayın və Supabase açarlarınızı daxil edin:
   ```bash
   copy .env.example .env.local
   ```
   *(Supabase açarları hələ yoxdursa da, sayt nümunə məlumatlarla lokalda açılır.)*
3. Tərtibat serverini başladın:
   ```bash
   npm run dev
   ```
4. Brauzerdə `http://localhost:3000` ünvanını açın.

## Production Build Yoxlanışı

```bash
npm run typecheck
npm run build
npm run start
```

Saytı internetə çıxarmaq üçün addım-addım [DEPLOY.md](./DEPLOY.md) bələdçisini oxuyun.
