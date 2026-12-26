# SoccerFinder — Yeni Formatlanmış Kompüterdə İşə Salma Bələdçisi

Bu bələdçi yeni formatlanmış Windows kompüterində **SoccerFinder** (Next.js 15 + React 19 + TypeScript) layihəsini sıfırdan işə salmaq üçün lazım olan bütün proqramları və əmrləri əhatə edir.

---

## 1. Endirib Quraşdırmalı Olduğun Proqramlar

### Mütləq lazımdır:
1. **Node.js (LTS — v22.x tövsiyə olunur)**
   - Endirmə linki: https://nodejs.org/
   - **LTS** versiyasını seç və quraşdır (`npm` avtomatik onunla birlikdə quraşdırılır).
   - Quraşdırma zamanı bütün standart seçimləri saxla (*Add to PATH* aktiv olmalıdır).

### Tövsiyə olunur (opsional):
2. **Git for Windows** (GitHub/Vercel işləri üçün)
   - Endirmə linki: https://git-scm.com/download/win
3. **Visual Studio Code** (kodu rahat açmaq və redaktə etmək üçün)
   - Endirmə linki: https://code.visualstudio.com/

---

## 2. Quraşdırmanı Yoxla

Node.js quraşdırıldıqdan sonra **PowerShell** (və ya Command Prompt) pəncərəsini **bağlayıb yenidən aç** və aşağıdakı əmrləri yaz:

```powershell
node -v
npm -v
```

Hər iki əmr versiya nömrəsi (məsələn `v22.x.x` və `10.x.x`) qaytarmalıdır.

---

## 3. Layihəni İşə Sal

PowerShell-də layihə qovluğuna keç:

```powershell
cd "C:\Users\Ramal\Downloads\SoccerFinder Slayd\SoccerFinder-main"
```

### Addım 1 — Paketləri quraşdır
```powershell
npm install
```

### Addım 2 — Environment faylını yarat (opsional)
```powershell
copy .env.example .env.local
```
> **Qeyd:** Supabase açarlarını hələ daxil etməsən belə, layihə daxili nümunə (fallback) məlumatlarla lokalda normal açılır. Real verilənlər bazası, giriş (Auth) və canlı bildirişlər üçün `.env.local` faylının içinə Supabase açarlarını yazmalısan.

### Addım 3 — Development serverini başlat
```powershell
npm run dev
```

Terminalda `Ready` yazısı çıxdıqdan sonra brauzerdə bu ünvanı aç:
- **http://localhost:3000**

> **Qeyd:** İlk dəfə işə salanda internet bağlantısı olmalıdır ki, Next.js Google Fonts-dan **Plus Jakarta Sans** və **Barlow Condensed (Bold Italic)** fontlarını çəkib lokal keşə yaza bilsin.

---

## 4. Digər Faydalı Əmrlər

```powershell
npm run typecheck   # TypeScript tiplərini yoxlayır
npm run lint        # Kod keyfiyyətini (ESLint) yoxlayır
npm run build       # Production build hazırlayır
npm run start       # Hazır build-i işə salır
```

---

## 5. Yeni Windows-da Tez-Tez Çıxan Problemlər

- **`npm : running scripts is disabled on this system` xətası çıxsa:**
  PowerShell-də bu əmri bir dəfə işlət:
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  ```
- **`node` və ya `npm` tanınmır (`not recognized`) xətası çıxsa:**
  Node.js quraşdırılandan sonra açıq qalan PowerShell / VS Code pəncərələrini tam bağlayıb yenidən aç (Windows PATH dəyişənlərini yeniləmək üçün).
- **Port 3000 məşğuldursa:**
  Next.js avtomatik `3001`-ə keçəcək, ya da özün təyin edə bilərsən:
  ```powershell
  npx next dev -p 3001
  ```
