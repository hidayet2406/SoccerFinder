# SoccerFinder — Sıfırdan İnternetə Çıxarmaq (Deploy) Bələdçisi

Bu bələdçi kompüterdə ilk dəfə sayt yayımlayan bir insan üçün yazılıb. Hər addımı sırayla edin. Heç bir addımı atlamayın.

---

## Əsas Terminlərin Sadə İzahı (1 cümlə ilə)

- **Terminal (PowerShell / Command Prompt):** Kompüterə mətnlə əmr yazdığınız qara və ya mavi pəncərədir.
- **Node.js:** Saytın kodunu kompüterdə işə salmaq və yığmaq üçün lazım olan əsas proqramdır.
- **Git:** Kodunuzun dəyişikliklərini saxlayan və internetə (GitHub-a) göndərən proqramdır.
- **Repo (Repository):** GitHub-da layihənizin fayllarının saxlandığı qovluqdur.
- **Migration:** Verilənlər bazasında cədvəlləri (oyunlar, meydançalar, istifadəçilər və s.) avtomatik yaradan SQL əmrlər faylıdır.
- **Seed məlumat:** Sayt boş görünməsin deyə bazaya əlavə edilən ilkin nümunə meydança və oyunlardır.
- **API açarı (Key):** Saytınızın verilənlər bazası ilə təhlükəsiz əlaqə qurması üçün verilən xüsusi şifrədir.
- **Environment Variable (Mühit dəyişəni):** Parol və API açarları kimi məxfi dəyərlərin kodun içində yox, ayrı təhlükəsiz yerdə saxlanılmasıdır.
- **RLS (Row Level Security):** Hər istifadəçinin bazada yalnız özünə icazə verilən məlumatları görə və dəyişə bilməsini təmin edən təhlükəsizlik qaydasıdır.
- **OAuth:** İstifadəçinin parol yaratmadan "Google ilə daxil ol" düyməsi ilə giriş etməsini təmin edən sistemdir.
- **Deploy:** Kompüterinizdəki saytı internetə yükləyib hamı üçün açıq hala gətirməkdir.
- **Domain (Domen):** Saytınızın internet ünvanıdır (məsələn: `soccerfinder.az`).
- **DNS:** Domen adını Vercel serverinə yönləndirən "telefon kitabçası" qeydləridir.

---

## 1. Lazım olan proqramlar (Node.js və Git)

### 1.1. Node.js quraşdırmaq
1. Brauzerdə `https://nodejs.org` saytını açın.
2. Yaşıl **"LTS"** yazılan böyük düyməyə klikləyin (tövsiyə olunan sabit versiyadır).
3. Yüklənən faylı açın və bütün pəncərələrdə **Next → Next → Install → Finish** düymələrinə klikləyin.

### 1.2. Git quraşdırmaq
1. Brauzerdə `https://git-scm.com/downloads` saytını açın.
2. **Windows** bölməsindən **Download for Windows** düyməsinə klikləyin.
3. Yüklənən faylı açın və bütün pəncərələrdə dəyişiklik etmədən **Next → Install → Finish** klikləyin.

### 1.3. Yoxlamaq
1. Windows menyusundan **PowerShell** açıb bu əmrləri bir-bir yazıb **Enter** basın:
   ```powershell
   node -v
   npm -v
   git --version
   ```
2. **Nə görməliyəm:** Hər əmrin altında versiya nömrəsi görünməlidir (məsələn: `v22.x.x`, `10.x.x`, `git version 2.x.x`). Əgər "is not recognized" yazarsa, PowerShell-i bağlayıb yenidən açın.

---

## 2. GitHub hesabı açmaq və layihəni GitHub-a yükləmək

1. Brauzerdə `https://github.com` saytını açın.
2. Yuxarı sağ küncdə **Sign up** düyməsinə klikləyin, email, parol və istifadəçi adı yazıb hesabınızı yaradın (email-ə gələn kodu təsdiqləyin).
3. Daxil olduqdan sonra yuxarı sağ küncdə **`+`** işarəsinə klikləyin → **New repository** seçin.
4. **Repository name** yerinə `soccerfinder` yazın.
5. **Private** (yalnız siz görəsiniz) və ya **Public** (hamı görsün) seçin. *Private tövsiyə olunur.*
6. Aşağıdakı yaşıl **Create repository** düyməsinə klikləyin.
7. **Nə görməliyəm:** İçində `https://github.com/ISTIFADECI_ADINIZ/soccerfinder.git` kimi bir link olan səhifə açılacaq. Bu linki kopyalayın.
8. PowerShell-i açın və layihə qovluğuna keçin:
   ```powershell
   cd "C:\Users\Ramal\.gemini\antigravity\scratch\soccerfinder"
   ```
9. Aşağıdakı əmrləri **bir-bir** işlədin:
   - `git init` — Bu qovluqda Git izləməsini başladır.
   - `git add .` — Layihədəki bütün faylları (`.env.local` xaric!) yükləməyə hazırlayır.
   - `git commit -m "SoccerFinder ilkin versiya"` — Faylları "ilkin versiya" adı ilə paketləyir.
   - `git branch -M main` — Əsas budağın adını `main` edir.
   - `git remote add origin https://github.com/ISTIFADECI_ADINIZ/soccerfinder.git` — Kompüterinizdəki qovluğu GitHub-dakı repo-ya bağlayır *(linki öz linkinizlə əvəz edin!)*.
   - `git push -u origin main` — Bütün kodu GitHub-a göndərir.
10. İlk dəfə göndərəndə brauzer pəncərəsi açılıb GitHub-a giriş istəyə bilər — **Sign in with your browser** klikləyib təsdiqləyin.
11. **Nə görməliyəm:** GitHub səhifəsini yeniləyəndə (`F5`) `src`, `supabase`, `package.json` kimi fayllarınız orada görünməlidir.

---

## 3. Supabase hesabı və yeni layihə yaratmaq

Supabase — saytınızın verilənlər bazası (oyunlar, meydançalar, istifadəçilər) və giriş (login) sistemidir.

1. `https://supabase.com` saytını açın və **Start your project** düyməsinə klikləyin.
2. **Continue with GitHub** seçərək bayaq açdığınız GitHub hesabı ilə daxil olun.
3. **New Project** düyməsinə klikləyin.
4. Sahələri belə doldurun:
   - **Organization:** Adınız olan təşkilatı seçin.
   - **Name:** `soccerfinder` yazın.
   - **Database Password:** Güclü bir parol yaradın və **mütləq bir dəftərə və ya parol menecerinə qeyd edin!** (Sonradan lazım ola bilər).
   - **Region:** **Central EU (Frankfurt)** seçin (Bakıya ən yaxın və sürətli serverlərdəndir).
5. Yaşıl **Create new project** düyməsinə klikləyin.
6. **Nə görməliyəm:** 1–2 dəqiqə gözlədikdən sonra layihənin əsas paneli (Dashboard) yaşıl "Active" işarəsi ilə açılacaq.

---

## 4. Migration-ları işə salmaq və Seed məlumatı yükləmək

Bunu etməyin **2 yolu** var. Yeni başlayanlar üçün **Üsul A** ən asandır!

### Üsul A: Supabase SQL Editor ilə (Ən asan — tövsiyə olunur)
1. Supabase sol menyusunda **SQL Editor** bölməsinə klikləyin.
2. **New query** düyməsinə klikləyin.
3. Kompüterinizdə `supabase/migrations/20261219000001_initial_schema.sql` faylını Notepad və ya VS Code ilə açın, bütün mətni kopyalayın (`Ctrl+A`, `Ctrl+C`).
4. Supabase SQL Editor pəncərəsinə yapışdırın (`Ctrl+V`) və sağ aşağıdakı yaşıl **Run** düyməsinə klikləyin.
   - **Nə görməliyəm:** Aşağıda `Success. No rows returned` yazılacaq.
5. Yenidən **New query** klikləyin. Bu dəfə `supabase/migrations/20261219000002_rls_and_functions.sql` faylının bütün mətnini kopyalayıb yapışdırın və **Run** klikləyin.
   - **Nə görməliyəm:** `Success. No rows returned`.
6. Yenidən **New query** klikləyin. `supabase/migrations/20261221000001_backfill_missing_profiles.sql` faylını işə salın. Bu, profil trigger-i quraşdırılmadan əvvəl yaradılmış hesablara çatışmayan profilləri əlavə edir.
7. Yenidən **New query** klikləyin. `supabase/migrations/20261221000002_profile_table_grants.sql` faylını işə salın. Bu, daxil olmuş istifadəçilərə profil cədvəlinə lazım olan SQL icazələrini verir; sətir qaydalarını RLS siyasətləri qoruyur.
8. Yenidən **New query** klikləyin. `supabase/migrations/20261222000001_match_required_roles.sql` faylını işə salın. Bu, oyunlar üçün tələb olunan mövqeləri saxlamaq üçün sütun əlavə edir.
9. Yenidən **New query** klikləyin. `supabase/migrations/20261222000002_role_counts_and_organizer_names.sql` faylını işə salın. Bu, mövqelər üzrə oyunçu saylarını saxlayır və mövcud elanlarda təşkilatçı adlarını profil ad-soyadı ilə yeniləyir.
10. Yenidən **New query** klikləyin. `supabase/migrations/20261222000003_matches_public_read.sql` faylını işə salın. Bu, ana səhifənin açıq oyun elanlarını oxumasına icazə verir; RLS siyasəti yenə tətbiq olunur.
11. Yenidən **New query** klikləyin. Bu dəfə `supabase/seed.sql` faylının bütün mətnini kopyalayıb yapışdırın və **Run** klikləyin.
   - **Nə görməliyəm:** `Success. No rows returned`.
12. Yoxlamaq üçün sol menyudan **Table Editor** bölməsinə klikləyin.
   - **Nə görməliyəm:** `matches` (6 oyun), `pitches` (6 meydança), `profiles`, `match_requests`, `reservations`, `goalkeeper_listings`, `goalkeeper_bookings`, `notifications` cədvəllərini görəcəksiniz.

### Üsul B: Supabase CLI ilə (İstəyə bağlı)
PowerShell-də layihə qovluğunda:
```powershell
npx supabase login
npx supabase link --project-ref SIZIN_PROJECT_ID
npx supabase db push
```
*(SIZIN_PROJECT_ID Supabase URL-dəki `https://` ilə `.supabase.co` arasındakı hissədir.)*

---

## 5. Supabase Auth ayarları (Giriş, Google və Redirect URL-lər)

### 5.1. Email ilə giriş / qeydiyyat
1. Sol menyuda **Authentication** → **Providers** bölməsinə klikləyin.
2. **Email** üzərinə klikləyin və **Enable Email provider** açıq olduğuna əmin olun.
3. İlk test zamanı təsdiq maili gözləməmək üçün istəsəniz **Confirm email** seçimini müvəqqəti söndürə bilərsiniz (production-da açıq saxlamaq daha təhlükəsizdir). **Save** klikləyin.

### 5.2. Google ilə giriş (OAuth)
1. Brauzerdə `https://console.cloud.google.com` açın və Google hesabınızla daxil olun.
2. Yuxarı solda **Select a project** → **New Project** → adını `SoccerFinder` yazıb **Create** klikləyin.
3. Axtarış yerinə **OAuth consent screen** yazıb açın:
   - User Type: **External** seçib **Create** klikləyin.
   - App name: `SoccerFinder`, Support email: öz emailinizi yazın, aşağıda Developer contact email: öz emailinizi yazın.
   - **Save and Continue** ilə sona qədər keçin.
4. Sol menyudan **Credentials** → yuxarıda **+ CREATE CREDENTIALS** → **OAuth client ID** seçin.
5. Application type: **Web application**, Name: `SoccerFinder Web`.
6. **Authorized redirect URIs** bölməsində **+ ADD URI** klikləyin və Supabase-dən götürəcəyiniz Callback URL-i yapışdırın:
   - Onu tapmaq üçün Supabase-də **Authentication → Providers → Google** bölməsini açın — orada **Callback URL (for OAuth)** yazan linki kopyalayın (`https://SIZIN_PROJECT_ID.supabase.co/auth/v1/callback`).
7. Google-da **Create** düyməsinə klikləyin.
8. **Nə görməliyəm:** Ekranda **Client ID** və **Client Secret** çıxacaq. İkisini də kopyalayın.
9. Supabase-ə qayıdın (**Authentication → Providers → Google**):
   - **Enable Sign in with Google** açın.
   - **Client ID** və **Client Secret** xanalarına yapışdırın.
   - **Save** klikləyin.
10. Əgər `Unsupported provider: provider is not enabled` xətası çıxırsa, Google provider Supabase-də aktiv edilməyib və ya Save edilməyib. Bu xəta Vercel kodundan deyil, Supabase Auth konfiqurasiyasından gəlir.

### 5.3. Site URL və Redirect URL-lər
1. Supabase sol menyusunda **Authentication → URL Configuration** bölməsinə klikləyin.
2. **Site URL** xanasına hələlik `http://localhost:3000` yazın *(Vercel-ə deploy etdikdən sonra bunu Vercel linkinə dəyişəcəyik — Addım 9)*.
3. **Redirect URLs** bölməsində **Add URL** klikləyib bunları əlavə edin:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/**`
   - `https://SIZIN-VERCEL-DOMENINIZ.vercel.app/auth/callback`
   - `https://SIZIN-VERCEL-DOMENINIZ.vercel.app/**`
4. **Save** düyməsinə klikləyin.

---

## 6. API açarlarını harada tapmaq olar?

1. Supabase sol menyusunda ən aşağıda dişli çarx işarəsinə (**Project Settings**) klikləyin.
2. **API** (və ya **API Keys**) bölməsinə klikləyin.
3. Bu dəyərləri görəcəksiniz:
   - **Project URL** (`https://xxxxx.supabase.co`) — İctimaidir, brauzerdə istifadə oluna bilər.
   - **anon / public key** — İctimaidir, brauzerdə istifadə oluna bilər (təhlükəsizliyi RLS təmin edir).
   - **service_role / secret key** — **ÇOX MƏXFİDİR!** Bu açarı HEÇ VAXT heç kimə göndərməyin, GitHub-a yükləməyin və `NEXT_PUBLIC_` ilə başlayan dəyişənə yazmayın!

---

## 7. `.env.local` faylının doldurulması (Lokal test üçün)

1. Layihə qovluğunda `.env.example` faylını kopyalayıb adını `.env.local` qoyun:
   ```powershell
   copy .env.example .env.local
   ```
2. `.env.local` faylını Notepad və ya VS Code ilə açın və Supabase-dən kopyaladığınız dəyərləri yapışdırın:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SIZIN_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=SIZIN_ANON_KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   SUPABASE_SERVICE_ROLE_KEY=
   ```
3. Faylı yadda saxlayın (`Ctrl+S`).
4. PowerShell-də `npm run dev` yazıb brauzerdə `http://localhost:3000` açaraq lokalda test edə bilərsiniz.

---

## 8. Vercel hesabı açmaq və saytı Deploy etmək

Vercel — Next.js saytınızı pulsuz və sürətli şəkildə internetə çıxaran platformadır.

1. `https://vercel.com` saytını açın və **Sign Up** klikləyin.
2. **Continue with GitHub** seçərək GitHub hesabınızla daxil olun.
3. Əsas səhifədə **Add New... → Project** düyməsinə klikləyin.
4. Siyahıdan `soccerfinder` repo-sunu tapıb yanındakı **Import** düyməsinə klikləyin.
5. Açılan səhifədə **Environment Variables** bölməsinə klikləyib genişləndirin və aşağıdakı 3 dəyişəni bir-bir əlavə edin (**Name** → **Value** → **Add**):
   - `NEXT_PUBLIC_SUPABASE_URL` = Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Supabase anon/public key
   - `NEXT_PUBLIC_SITE_URL` = hələlik `https://soccerfinder.vercel.app` (deploy bitəndə dəqiq linklə yeniləyə bilərsiniz)
6. Aşağıdakı qara **Deploy** düyməsinə klikləyin.
7. **Nə görməliyəm:** Təxminən 1–2 dəqiqə "Building" gedəcək, sonra konfeti şəkli ilə **"Congratulations!"** və saytınızın canlı linki (məsələn: `https://soccerfinder-xxx.vercel.app`) görünəcək!

---

## 9. Deploy-dan sonra Supabase-də Site URL-i dəyişmək

Bu addım ÇOX VACİBDİR, yoxsa giriş/qeydiyyat və Google login işləməyəcək!

1. Vercel-dəki saytınızın canlı linkini kopyalayın (məsələn: `https://soccerfinder-xxx.vercel.app`).
2. Supabase-ə keçin → **Authentication → URL Configuration**.
3. **Site URL** yerinə Vercel linkinizi yapışdırın: `https://soccerfinder-xxx.vercel.app`
4. **Redirect URLs** bölməsinə bunları əlavə edin:
   - `https://soccerfinder-xxx.vercel.app/auth/callback`
   - `https://soccerfinder-xxx.vercel.app/**`
5. **Save** düyməsinə klikləyin.
6. Vercel-də **Settings → Environment Variables** bölməsində `NEXT_PUBLIC_SITE_URL` dəyərini də bu dəqiq linkə dəyişin və **Deployments → Redeploy** klikləyin.

### Google OAuth `bad_oauth_state` xətası

Əgər Google-dan qayıdanda URL-də `error_code=bad_oauth_state` görünürsə, bu, Vercel build xətası deyil; Supabase OAuth state yoxlaması uğursuz olub. Aşağıdakı ünvanların hamısı eyni production domenindən istifadə etməlidir:

1. Supabase **Authentication → URL Configuration**: `Site URL` production domeninin kök ünvanı olsun, məsələn `https://soccerfinder-xxx.vercel.app`.
2. **Redirect URLs** siyahısına dəqiq `https://soccerfinder-xxx.vercel.app/auth/callback` əlavə edin. Lokal üçün `http://localhost:3000/auth/callback` ayrıca qala bilər.
3. Google Cloud OAuth client-də **Authorized redirect URI** yalnız Supabase-in göstərdiyi callback olsun: `https://<project-ref>.supabase.co/auth/v1/callback` (Vercel `/auth/callback` ünvanını Google-a yazmayın).
4. Supabase **Authentication → Providers → Google** bölməsində eyni Google Client ID/Secret saxlanıldığını və provider aktiv olduğunu yoxlayın.
5. Saytı production domenindən açın və həmin tabda Google girişini yenidən başladın. Preview/custom domenindən başladılmış flow-u başqa domenə qaytarmayın.

Kod yeniləndikdən sonra Git-də dəyişiklikləri commit edib Vercel-ə qoşulmuş branch-ə push edin; Vercel yeni deployment yaradacaq. Vercel-də **Deployments** bölməsində son deployment `Ready` olduqdan sonra production domenində `/login`, mobil başlıq, AZ/EN/RU seçimi və Google login-i yoxlayın. Environment variable dəyişibsə ayrıca **Redeploy** edin.

---

## 10. Öz domenini (`.az` və ya `.com`) Vercel-ə bağlamaq

Əgər `soccerfinder.az` kimi öz domeninizi almısınızsa:

1. Vercel-də layihənizi açın → **Settings → Domains**.
2. Xanaya domeninizi yazın (məsələn: `soccerfinder.az`) və **Add** klikləyin.
3. Vercel sizə DNS qeydlərini göstərəcək:
   - **A record** (`@` üçün): dəyər olaraq `76.76.21.21`
   - **CNAME record** (`www` üçün): dəyər olaraq `cname.vercel-dns.com`
4. Domeni aldığınız saytın panelinə daxil olun (məsələn: `online.az`, `domains.az`, `namecheap.com`, `cloudflare.com`).
5. **DNS Management / DNS Records** bölməsini açıb yuxarıdakı **A** və **CNAME** qeydlərini əlavə edin və yadda saxlayın.
6. **Nə görməliyəm:** 5 dəqiqədən 24 saata qədər Vercel-də domenin yanında yaşıl **Valid Configuration** yazılacaq və SSL (kilid işarəsi / `https://`) avtomatik aktiv olacaq.
7. Sonra Supabase **Authentication → URL Configuration** bölməsində yeni `https://soccerfinder.az` və `https://soccerfinder.az/auth/callback` ünvanlarını da əlavə edin.

---

## 11. Production Yoxlama Siyahısı

Saytı canlı linkdən açın və bunları bir-bir yoxlayın:

- [ ] Əsas səhifə dizaynı düzgün açılır (Light/Dark tema və AZ/EN/RU dili işləyir).
- [ ] **Format filtri** (5v5 / 6v6 / 7v7) və **"Yalnız təcili"** düyməsi işləyir.
- [ ] **Qeydiyyat** (`/register`): yeni hesab yarada bilirsiniz.
- [ ] **Giriş** (`/login`): email+parol və Google ilə daxil ola bilirsiniz.
- [ ] **Oyun yaratmaq:** `+ Yarat` modalı ilə yeni oyun əlavə edirsiniz və səhifəni yeniləyəndə (`F5`) oyun hələ də oradadır.
- [ ] **Oyuna qoşulmaq:** başqa hesabla oyuna qoşulma sorğusu göndərirsiniz, oyun sahibi `/profile` səhifəsində sorğunu görüb **Qəbul** / **Rədd** edə bilir.
- [ ] **Rezervasiya** (`/rezervasiya`): bir saatı rezerv edirsiniz; həmin saat başqa istifadəçi üçün artıq **dolu (xətt çəkilmiş)** görünür.
- [ ] **Qapıçı bazarı** (`/qapicilar`): qapıçı elanı əlavə etmək və sifariş göndərmək işləyir.
- [ ] **Bildirişlər:** yuxarıdakı zəng işarəsində yeni sorğu / rezervasiya bildirişi görünür.

---

## 12. Tez-tez rast gəlinən xətalar və həlli

1. **Vercel-də "Build failed" xətası:**
   - Səbəb: TypeScript və ya sintaksis xətası.
   - Həll: Kompüterinizdə PowerShell-də `npm run build` işlədin. Çıxan qırmızı sətri düzəldib kodu yenidən GitHub-a `git push` edin.
2. **"Invalid redirect URL" xətası (login və ya Google giriş zamanı):**
   - Səbəb: Vercel linkiniz Supabase-də icazə verilən siyahıda yoxdur.
   - Həll: Supabase → **Authentication → URL Configuration → Redirect URLs** bölməsinə `https://SIZIN_VERCEL_LINKINIZ/auth/callback` əlavə edib **Save** basın.
3. **Səhifədə məlumatlar boş gəlir (RLS səbəbindən):**
   - Səbəb: `20261219000002_rls_and_functions.sql` və ya `seed.sql` işə salınmayıb.
   - Həll: Addım 4-ə qayıdıb SQL Editor-də hər iki faylı **Run** edin.
4. **"Environment variable missing" / Supabase qoşulmayıb mesajı:**
   - Səbəb: Vercel-də və ya `.env.local` faylında dəyişən adı səhv yazılıb (məsələn: boşluq qalıb).
   - Həll: Adların dəqiq belə olduğunu yoxlayın: `NEXT_PUBLIC_SUPABASE_URL` və `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Dəyişdikdən sonra Vercel-də **Redeploy** etməyi unutmayın.

---

## 13. Sonrakı addımlar: Backup, Monitorinq və Analytics

1. **Backup (Ehtiyat nüsxə):** Supabase → **Database → Backups**. Pulsuz planda istəsəniz vaxtaşırı **SQL Editor** və ya `pg_dump` ilə baza ehtiyat nüsxəsini kompüterinizə saxlayın. Pro plana keçdikdə avtomatik gündəlik backup aktiv olur.
2. **Vercel Analytics (Ziyarətçi statistikası):** Vercel → layihəniz → **Analytics** bölməsinə klikləyin → **Enable** basın. Saytınıza neçə nəfərin girdiyini və hansı səhifələrin populyar olduğunu görəcəksiniz.
3. **Monitorinq və Loqlar:** Xəta olarsa Vercel → **Logs** və Supabase → **Logs → Postgres / Auth** bölmələrinə baxaraq problemin səbəbini dərhal görə bilərsiniz.
4. **Kod yeniləməsi:** Gələcəkdə kodda dəyişiklik etsəniz, sadəcə bu 3 əmri işlədin — Vercel saytı avtomatik yeniləyəcək:
   ```powershell
   git add .
   git commit -m "Yeni deyisiklikler"
   git push
   ```
