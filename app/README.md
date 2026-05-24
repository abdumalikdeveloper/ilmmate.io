# ilmmate

**Sun'iy intellektга asoslangan shaxsiy o'qish hamrohi.** Istalgan o'quv
materialini yuklang — PDF, ma'ruza yozuvi, qo'lyozma konspekt fotosi, YouTube
havolasi — va ilmmate uni *aynan sizning o'rganish uslubingizга* moslab
fleshkarta, test, mind-map va qisqachaга aylantiradi. Zaif tomonlaringizни
kuzatadi, takrorlashни interval bo'yicha rejalashtiradi va siz bilan birga
o'sadi.

Avval o'zbek tilli bozor uchun qurilган (barcha foydalanuvchиға ko'rinadigan
matn o'zbek tilida, lotin yozuvида), boshqa tillarға kengaytirilишга
mo'ljallangan.

> **ilmmate "yana bitta AI test generatori" emas.** Bu o'qish *hamrohi*: har bir
> o'quvchini profillaydi (VARK), materialни uning uslubигa moslaydi, nimada
> qiynalganini eslab qoladi va uni jadval bo'yicha mustahkamlaydi.

---

## Mundarija

- [Nima qiladi](#nima-qiladi)
- [Texnologiyalar](#texnologiyalar)
- [Arxitektura](#arxitektura)
- [Repozitoriy tuzilishi](#repozitoriy-tuzilishi)
- [Lokal ishga tushirish](#lokal-ishga-tushirish)
- [Muhit o'zgaruvchilari](#muhit-ozgaruvchilari)
- [Asosiy funksiyalar qanday ishlaydi](#asosiy-funksiyalar-qanday-ishlaydi)
- [Yo'l xaritasi / rejalashtirilган funksiyalar](#yol-xaritasi--rejalashtirilgan-funksiyalar)
- [Tekshiruvchilar uchun eslatmalar](#tekshiruvchilar-uchun-eslatmalar)

---

## Nima qiladi

### O'qish vositalari
- **Universal yuklash** — PDF, Word, PowerPoint, rasm (OCR bilan), audio yozuv
  (avtomatik transkripsiya) va YouTube havolasi (transkript ajratiladi).
- **Istalgan materialdan AI yordamida o'quv vositalari:**
  - Fleshkarta (SM-2 interval takrorlash jadvali bilan)
  - Test (10 ta tanlovli savol)
  - Mind-map (Mermaid bilan chiziladi)
  - Qisqacha, ELI5 (sodda tushuntirish), misollar, o'rganish yo'l xaritasi
- **Suhbatdosh AI hamroh** — muayyan material haqida suhbatlashing yoki umumiy
  o'quv savollar bering.
- **Kunlik takrorlash navbati** — aynan bugun takrorlash kerak bo'lган
  kartalarni ko'rsatadi (SM-2).

### Shaxsiylashtirish
- **VARK o'rganish uslubини aniqlash** — qisqa so'rovnoma har bir o'quvchini
  Vizual / Auditiv / O'qish / Kinestetik bo'yicha profillaydi (bir nechta tanlash
  mumkin — ko'p odam aralash uslubга ega). Yaratilган material profilга moslanadi.
- **Bosqichli profil to'ldirish** — yosh, maqom, hudud, maqsad va h.k. — har
  qadamда bitta savol.

### Gamifikatsiya va motivatsiya
- **Nur tizimi** — XP'ga o'xshash valyuta, 9 daraja (Uchqun → Quyosh) va kunlik
  yig'ish chegarasi bilan. Daraja oshган sayin interfeys yorishadi.
- **Nishonlar** — 10 ta yutuq nishoni.
- **Streak (ketma-ketlik)** — kunlik faollik zanjiri, xavf ostида bo'lganda
  eslatma bilan.
- **Reytinglar** — global va sinf ichidagi.

### Jamiyat
- **Sinflar** — o'qituvchi sinf yaratadi (taklif kodi), o'quvchilar qo'shiladi.
  Har sinfда haftalik Nur reytingi, **ulashilган materiallar**, **guruh chati**
  va **berilган testlar** (natijalar reytingi bilan).
- **Streak hamrohlari** — kichik guruhlar (2–5 kishi), umumiy "hammasi yoki hech
  nima" streak bilan.
- **Musobaqalar** — vaqt bilan chegaralanган, g'olibga bonusли.
- **Kutubxona** — materiallarni ommaviy chop etish, boshqa o'quvchilarni
  kuzatish, baholash va sharh, materiallarга savol-javob (Q&A).
- **Ommaviy profillar** — `/u/[username]`, referrallar.

### Integratsiyalar
- **Telegram bot** — Telegram OTP orqali kirish, botга matn yoki fayl yuborib
  material qo'shish (tasdiqlash bilan), adminга yetib boradigan fikr bildirish
  (admin bot orqali javob bera oladi), hamda yutuq / kunlik takrorlash / haftalik
  hisobot bildirishnomalari.
- **Sayt ichi bildirishnomalar** — qo'ng'iroq ro'yxati: shaxsiy xabarlar, hamroh
  faolligi, nishonlar, daraja oshishi, savol-javob va yangi kuzatuvchilar.

### Sayqal (Polish)
- To'liq **yorug' / qorong'u / tizim** temasi.
- Fokus rejimi (Pomodoro) o'qish taymeri — katta modal + kichraytiriladigan pill.
- Yuklanish holatlari, skeletonlar va harakatni kamaytirish (reduced-motion)
  rejimи hamma joyда.

---

## Texnologiyalar

| Qatlam | Texnologiya |
|---|---|
| Til | TypeScript (boshdan-oxir) |
| Freymvork | Next.js 15 (App Router), React 19 |
| API | tRPC v11 (tip-xavfsiz RPC, REST shabloni shart emas) |
| Auth | Better-Auth (email+parol + email tasdiqlash, Google OAuth, Telegram OTP) |
| Ma'lumotlar bazasi | PostgreSQL, Drizzle ORM orqali |
| BD hosting | Supabase (production); Docker Postgres (lokal) |
| AI | Google Gemini 2.5 Flash (generatsiya, OCR, audio transkripsiya, chat) |
| Fayl saqlash | Cloudflare R2 (S3'ga mos) |
| Email | Resend |
| Rate limiting | Upstash Redis (ixtiyoriy; o'rnatilmasa o'tkazib yuboriladi) |
| Stillar | Tailwind CSS, maxsus dizayn-token tizimi (CSS o'zgaruvchilar) |
| Diagrammalar | Mermaid |
| Monorepo | Turborepo + pnpm workspaces |
| Runtime | Node.js ≥ 20 |

---

## Arxitektura

ilmmate — bu **pnpm + Turborepo monorepo**. Biznes-mantiq ulashilган paketlarда
joylashган, shuning uchun uni Next.js ilovasidан mustaqil ravishда qayta
ishlatish va sinash mumkin.

```
┌─────────────────────────────────────────────────────────┐
│  apps/app  (Next.js 15 — asosiy mahsulot, port 3001)     │
│  apps/web  (Next.js 15 — marketing sayti, port 3000)     │
└───────────────┬─────────────────────────────────────────┘
                │ import qiladi
┌───────────────▼─────────────────────────────────────────┐
│  packages/api        tRPC routerlar (27 ta)              │
│  packages/auth       Better-Auth, Telegram, bildirishnoma│
│  packages/ai         Gemini wrapperlar (12 ta modul)     │
│  packages/processing PDF/DOCX/PPTX ajratish, YouTube     │
│  packages/storage    Cloudflare R2 (S3) klient           │
│  packages/db         Drizzle schema (65 jadval) + klient │
│  packages/ui         Dizayn tizimi + ulashilган komponent│
│  packages/env        Tip-xavfsiz env tekshiruv (zod)     │
│  packages/config     Ulashilган Tailwind / TS config     │
└──────────────────────────────────────────────────────────┘
```

**Boshdan-oxir tip xavfsizligi:** ma'lumotlar bazasi schemasi (Drizzle) tRPC
routerlarига, ular esa tRPC klient orqali React ilovasига oqib o'tadi — ustun
nomини o'zgartirsangiz, bu UI'да kompilyatsiya xatosи bo'ladi. Hech qanday
tipsiz API chegarasi yo'q.

---

## Repozitoriy tuzilishi

```
ilmmate/
├── apps/
│   ├── app/                 # Asosiy mahsulot (autentifikatsiyali ilova)
│   │   └── app/             # Next.js App Router sahifalari
│   │       ├── (app)/       # Himoyalangan yo'llar (dashboard, today, settings…)
│   │       ├── (auth)/      # Kirish / ro'yxat / tasdiqlash
│   │       ├── onboarding/  # VARK + bosqichli profil
│   │       └── api/         # Route handlerlar (tRPC, auth, telegram, cron)
│   └── web/                 # Marketing sayti
├── packages/
│   ├── ai/                  # Gemini: fleshkarta, test, ocr, audio, chat, …
│   ├── api/                 # tRPC routerlar (backend)
│   ├── auth/                # Better-Auth, Telegram, bildirishnomalar
│   ├── db/                  # Drizzle schema + migratsiyalar
│   ├── env/                 # zod bilan tekshirilган muhit
│   ├── processing/          # Hujjatdan matn ajratish
│   ├── storage/             # R2 yuklash/yuklab olish
│   ├── ui/                  # Dizayn tizimi
│   └── config/              # Ulashilган config
├── scripts/                 # Telegram webhook yordamchisi va h.k.
├── docker-compose.yml       # Lokal Postgres
└── .env.example             # Barcha env o'zgaruvchilar, izohli
```

Repo ildizidagi `PHASE_*_NOTES.md` fayllari — qurilish davomidagi ishlanма
loglari. Funksiya qanday yig'ilганини kuzatmoqchи bo'lsangiz foydali.

---

## Lokal ishga tushirish

**Talablar:** Node ≥ 20, pnpm ≥ 9, Docker (lokal Postgres uchun).

```bash
# 1. Bog'liqliklarni o'rnatish
pnpm install

# 2. Lokal Postgres'ni ishga tushirish
docker compose up -d

# 3. Muhitni sozlash
cp .env.example .env.local
#    So'ng BETTER_AUTH_SECRET ni o'rnating — quyidagи bilan generatsiya qiling:
#    openssl rand -base64 32

# 4. Schemani yaratish
pnpm --filter @ilmmate/db db:push

# 5. (ixtiyoriy) ma'lumot urug'lash
pnpm --filter @ilmmate/db db:seed

# 6. Ilovani ishga tushirish
pnpm dev --filter @ilmmate/app
#    → http://localhost:3001
```

**Ilova ixtiyoriy kalitlarsiz ham ishlayveradi.** `RESEND_API_KEY` bo'lmasa,
email tasdiqlash kodi emailга emas, dev konsolга chiqadi. `GOOGLE_AI_API_KEY`
bo'lmasa, AI funksiyalari xatolik bilan to'xtaydi (ilova qulamaydi). Faqat
ma'lumotlar bazasi va auth maxfiy kaliti bilan mahsulotning ko'p qismини ko'rish
mumkin.

Foydali skriptlar:

```bash
pnpm typecheck        # butun monorepo'ni tip-tekshirish
pnpm lint             # lint
pnpm build            # production build
pnpm tg:webhook:set <public-url>   # Telegram botni serverга yo'naltirish
```

---

## Muhit o'zgaruvchilari

Barcha o'zgaruvchilar [`.env.example`](./.env.example) faylida izohlanган.
Qisqacha:

| Ishга tushirish uchun majburiy | Vazifasi |
|---|---|
| `DATABASE_URL`, `DATABASE_DIRECT_URL` | Postgres ulanishi |
| `BETTER_AUTH_SECRET` | sessiya imzolash (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | asosiy URL (masalan `http://localhost:3001`) |

| Ixtiyoriy (funksiya yoqadi) | Nimani yoqadi |
|---|---|
| `GOOGLE_AI_API_KEY` | barcha AI generatsiya, OCR, audio, chat |
| `R2_*` | fayl yuklash |
| `RESEND_API_KEY` | haqiqiy tasdiqlash emaillari |
| `GOOGLE_CLIENT_ID/SECRET` | Google bilan kirish |
| `TELEGRAM_BOT_TOKEN` + webhook secret | Telegram kirish va bot |
| `UPSTASH_REDIS_*` | rate limiting |
| `CRON_SECRET` | eslatма endpointlarини himoyalaydi |

Maxfiy kalitlar hech qachon commit qilinmaydi — `.gitignore` barcha `.env*`
fayllarini (example'dan tashqari) chiqarib tashlaydi.

---

## Asosiy funksiyalar qanday ishlaydi

**Interval takrorlash (SM-2).** Har bir fleshkarta o'zining oson-faktori,
intervali va muddatини saqlaydi. Kartani baholash (Bilmadim / Qiyin / Yaxshi /
Oson) bularni SM-2 algoritmi orqали yangilaydi; kunlik navbat esa faqat bugun
muddati kelган kartalarni ko'rsatadi.

**Material → o'quv vositalari quvuri.** Yuklash → fayl R2'ga tushadi → matn
ajratiladi (hujjatlar uchun `packages/processing`, rasm uchun Gemini Vision,
yozuv uchun Gemini audio, YouTube uchun transkript API) → materialning `rawText`
maydonига saqlanadi → AI modullari (`packages/ai`) shu matndan talab bo'yicha
fleshkarta/test/qisqacha yaratadi.

**VARK shaxsiylashtirish.** Onboarding so'rovnomasi o'quvchини to'rt uslub
bo'yicha baholaydi; profil saqlanadi va generatsiya promptlarига uzatiladi,
shunда natija o'quvchining kuchli tomonига moyil bo'ladi.

**Telegram orqали material qo'shish.** Bog'langan foydalanuvchi botга matn yoki
fayl yuboradi → u "kutilayotган" sifatида saqlanadi → bot inline tugmalar bilan
tasdiqlashни so'raydi → tasdiqlanса, haqiqiy material yaratiladi (fayllar R2'ga
yuklanib, matn ajratiladi).

**Tip-xavfsiz, xatога chidamli bildirishnomalar.** Yutuq/ijtimoiy hodisalar
"best-effort" bildirishnoma yuboradi (`void import(...).catch(...)`), shunда
bildirishnoma xatosi asosiy amalни hech qachon buzmaydi.

---

## Yo'l xaritasi / rejalashtirilган funksiyalar

Bugungi holat — ishlaydigan MVP. Keyingi rejalar:

**Ko'proq kirish turlari**
- Ko'proq fayl formatlari: oddiy `.txt`/Markdown, `.epub` elektron kitoblar,
  ko'p sahifali skanerlanган PDF (har sahifа OCR bilan), jadvallar.
- Veb sahifa / Wikipedia import (havola qo'ying → maqola materialга aylanadi).
- Ilova ichида jonli ma'ruza yozib olish (yozib olish → transkripsiya → material
  bir qadamда).

**Boyroq baholash**
- Qo'shimcha test turlari: bo'sh joy to'ldirish, AI baholaydigan qisqa yozma
  javoblar, to'g'ri/noto'g'ri, moslashtirish.
- **Adaptiv qiyinlik** — savollar natijага qarab qiyinlashadi/osonlashadi.
- Imtihon rejimi — vaqtли mock testlar (masalan DTM/IELTS uslubида).

**Chuqurroq shaxsiylashtirish**
- Bilim bo'shliqlarини kuzatish — avtomatik ravishда maqsadli takrorlash to'plami
  yaratish.
- Materiallararo tushuncha bog'lash ("bu g'oyani 3 ta materialда ko'rgandingiz").

**Hamkorlik**
- Ulashilган sinf fleshkarta to'plami (butun sinf birga takrorlaydigan bitta
  to'plam).
- Sinf chatида real-time mavjudlik.

**Platforma**
- Ko'p tilli interfeys (avval o'zbek, keyin rus, ingliz va boshqalar).
- Mahalliy mobil ilova.
- Production deploy (Supabase prod, Vercel, R2, Sentry/PostHog kuzatuv).
- O'qituvchi analitika paneli (sinflar uchun har bir o'quvchи progressi).

**Monetizatsiya (rejada)**
- Kunlik AI chegarasи bilan freemium; cheksiz AI + ilg'or vositalar uchun
  Premium obuna; maktab va o'quv markazlari uchun B2B litsenziya.

---

## Tekshiruvchilar uchun eslatmalar

- **Mantiq qayerda:** biznes-mantiq `packages/` ичида, Next.js ilovasida emas.
  `packages/api/src/routers/` (backend yuzasi) va `packages/db/src/schema/`
  (ma'lumotlar modeli) dan boshlang.
- **Bitta til, boshdan-oxir:** hamma joyда TypeScript, tiplar Drizzle va tRPC
  orqали BD → API → UI bo'ylab oqadi. Qo'lда yozilган API tiplari yo'q.
- **Foydalanuvchиға ko'rinadigan matn — o'zbekcha** (ishga tushirish bozori).
  Kod, izohlar va bu README — inglizcha emas, foydalanuvchи matni o'zbekcha.
- **Xatога chidamlilik** ataylab qo'yilган: ixtiyoriy kalit yo'q bo'lsa, funksiya
  ilovани buzmasдан, aniq xabar bilan o'chadi — shuning uchun loyihani qisman
  sozlangan holда ham ishga tushirish oson.
- `PHASE_*_NOTES.md` fayllari qurilишни xronologik tartibда hujjatlashtiradi —
  qarorlar va kelishuvlarни ko'rmoqчи bo'lsangiz.

---

*ilmmate — har bir o'quvchи uchun shaxsiy o'qish hamrohi.*
