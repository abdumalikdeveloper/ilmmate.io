# Phase 8b — YouTube, Saqlangan va Pomodoro

**Status:** Tugatildi.

3 ta yangi feature qo'shildi. Hammasi mavjud infrastrukturadan foydalanadi va deploy oldidan oxirgi qo'shimcha.

---

## 1. YouTube transcript import

YouTube havolasidan video transkriptini olib, material sifatida saqlash.

**Joylashuv:** `/materials` → yuklash zonasi → "YouTube havola" tab

**Foydalanish:**
1. YouTube link kiriting (https://www.youtube.com/watch?v=... yoki youtu.be/...)
2. (Ixtiyoriy) Sarlavhani o'zingiz tanlang
3. "Transkriptni olish"
4. Avtomatik flashkartalar/summary/quiz yaratilishi mumkin

**Cheklov:**
- Faqat subtitri yoki avtomatik yozuvi bor videolar
- Musiqa, dialogsiz videolar mos kelmaydi
- O'zbek tilini ustun ko'radi, bo'lmasa default'ga o'tadi

**Backend:**
- `packages/processing/src/youtube.ts` — `extractFromYoutube(urlOrId)`, `parseYoutubeId(url)`
- `youtube-transcript` ^1.2.1 npm paket
- Document router: `createFromYoutube({url, title?})` endpoint
- `sourceType: 'youtube'` qiymati DB'da saqlanadi
- Metadata'da `videoId` va `wordCount`

---

## 2. Formula & Definition Saver

Muhim formulalar, ta'riflar va teoremalarni alohida saqlash.

**Joylashuv:** `/saved` (mobile menu'da link)

**Funksiyalar:**
- 3 ta turi: **Formula** (∑), **Ta'rif** (◉), **Teorema** (△)
- Markdown qo'llab-quvvatlanadi (LaTeX-style emas, oddiy)
- Teglar bilan saralash (vergul orqali kiritiladi)
- Filtr: Hammasi / Formula / Ta'rif / Teorema
- Qidiruv (label + content)
- O'chirish

**Backend:**
- DB schema mavjud edi (`formulaEntry`, Phase 0 stub'idan)
- Yangi `savedRouter`: `create`, `list({kind?, search?})`, `counts`, `update`, `delete`
- Max 200 ta yozuv listing'da
- Counts endpoint filter chip'lar uchun

---

## 3. Pomodoro Timer

25 daqiqa fokus + 5 daqiqa dam olish sikllari. Floating overlay har sahifada.

**Joylashuv:** Bottom-right o'ng burchak, kichik tugma. Bosing — kengayadi.

**Funksiyalar:**
- **Boshlash** → 25 daqiqa fokus boshlanadi
- **Pauza** → vaqtinchalik to'xtatish
- **O'tkazish** → joriy bosqichni o'tkazib yuborish
- **Reset (↺)** → boshidan boshlash
- Avtomatik o'tish: focus → break → focus → ...
- Browser tab title'ida vaqt ko'rinadi: `🍅 24:35 · ilmmate`
- Tugaganda ovozli signal (Web Audio API, sof ton 0.5s)
- "Bugun N ta sikl tugatildi" hisoblagich

**Texnik:**
- `setInterval` 1s tick
- Phase'lar: `idle` | `focus` | `break` | `paused`
- LocalStorage **ishlatilmaydi** — sahifa yangilanganda reset (oddiy variant)
- App layout'da global mount — har autentifikatsiyalangan sahifada
- Closed state: kichik pill (chunki ekranni egallamasin)
- Open state: 280px floating panel

---

## Yangi/o'zgartirilgan fayllar

```
packages/processing/
├── src/youtube.ts             [yangi]
├── src/index.ts               [export qo'shildi]
└── package.json               [youtube-transcript dep]

packages/api/src/
├── routers/saved.ts           [yangi]
├── routers/document.ts        [createFromYoutube endpoint]
└── root.ts                    [saved mount]

apps/app/
├── app/(app)/
│   ├── layout.tsx             [PomodoroTimer mount]
│   └── saved/page.tsx         [yangi]
└── components/
    ├── app-header.tsx         [Saqlangan link]
    ├── pomodoro-timer.tsx     [yangi]
    └── upload-dropzone.tsx    [YouTube tab]
```

---

## Ishga tushirish

```bash
cd ~/Desktop
mv ilmmate ilmmate-phase8a
unzip ~/Downloads/ilmmate-phase8b.zip
cp ilmmate-phase8a/.env.local ilmmate/.env.local

cd ilmmate
ln -s ../../.env.local apps/app/.env.local
docker-compose up -d
pnpm install
# Yangi paket — youtube-transcript — qayta install kerak

# DB migration shart EMAS — schema o'zgarmagan (formulaEntry allaqachon bor edi)
```

```bash
pnpm dev --filter @ilmmate/app
```

---

## Sinash rejasi

### 1. YouTube
1. `/materials` ga keling
2. "YouTube havola" tab
3. Bunday videoni sinab ko'ring: `https://www.youtube.com/watch?v=jNQXAC9IVRw` ("Me at the zoo" — birinchi YouTube video, subtitri bor)
4. ~3-5 soniya — transkript yuklanadi
5. Material sahifaga o'tadi
6. Endi flashkartalar/summary yaratish mumkin

**Eslatma:** Ba'zi videolar subtitri yo'q — "Bu videoda subtitr mavjud emas" deydi. Bu normal.

### 2. Saqlangan
1. `/saved` ga keling (mobile menu)
2. "+ Yangi qo'shish"
3. Turi: Teorema · Sarlavha: "Pifagor teoremasi" · Mazmun: "a² + b² = c² (to'g'ri burchakli uchburchakda)" · Teglar: "matematika, geometriya"
4. "Saqlash" — list'da paydo bo'ladi
5. Filter chip'lar: "Teorema" bosing → faqat shu turi
6. Qidiruv: "pifagor" — topadi
7. Hover qilsangiz "o'chirish" tugma chiqadi

### 3. Pomodoro
1. Har autentifikatsiyalangan sahifada o'ng-pastda kichik **⏱ Fokus** tugma
2. Bosing → panel ochiladi
3. "Boshlash" — 25:00 dan teskari hisob
4. Browser tab'iga qarang — title'da `🍅 24:59 · ilmmate`
5. **Pauza** sinab ko'ring → "Davom etish"
6. **O'tkazish** → darrov dam olish boshlanadi (5:00)
7. **Reset (↺)** → boshidan 25:00
8. Tugaganda — ovozli signal va avtomatik phase o'zgaradi
9. "Bugun 1 ta sikl tugatildi" — fokus tugagach paydo bo'ladi

---

## Hozircha qilinmagan (post-launch)

- **YouTube playlist support** — bir nechta video bir vaqtda
- **YouTube vaqt belgisi (timestamps)** — kontentga link bilan
- **Saqlangan LaTeX rendering** — `\(...\)` syntaks bilan to'g'ri formulalar
- **Pomodoro custom durations** — 50/10, 90/15, va h.k.
- **Pomodoro auto-pause yo'qolganda** — tab passive bo'lsa to'xtatish
- **Pomodoro statistika** — haftalik fokus vaqt graf

---

## Keyingi qadam

Phase 8b tugatildi. **Mahsulot launch'ga 100% tayyor.**

**Phase 10 — Production deploy** keyingi sessiyada.
