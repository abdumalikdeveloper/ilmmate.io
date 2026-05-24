# ilmmate

**Sun'iy intellektга asoslangan shaxsiy o'qish hamrohi.** Istalgan o'quv
materialini yuklang — PDF, ma'ruza yozuvi, qo'lyozma fotosi, YouTube havolasi —
va ilmmate uni *aynan sizning o'rganish uslubingizга* moslab fleshkarta, test,
mind-map va qisqачага aylantiradi.

Avval o'zbek tilli bozor uchun qurilган, boshqa tillarға kengaytirilишга
mo'ljallangan.

---

## ⚡ Tekshiruvchilar uchun: qayerга qarash kerak

Bu repozitoriy **ikki qismdan** iborat:

| Papka | Nima | Domen | Texnologiya |
|---|---|---|---|
| [`app/`](./app) | **Asosiy ilova** — butun mahsulot mantiqи shu yerda | app.ilmmate.io | Next.js 15, tRPC, Drizzle, monorepo |
| [`landing/`](./landing) | Marketing / kirish sayti | ilmmate.io | Statik HTML / CSS / JS |

**Asosiy kodни tekshirmoqчи bo'lsangiz → [`app/`](./app) papkасига o'ting.**
Uning ичида to'liq texnik README bor: arxitektura, ishga tushirish, funksiyalar.

Asosiy mantiqни ko'rish uchun eng yaxshi boshlanish nuqtalари (app ичида):
- `app/packages/api/src/routers/` — backend (27 ta tRPC router)
- `app/packages/db/src/schema/` — ma'lumotlar modeli (65 jadval)
- `app/packages/ai/src/` — AI modullari (Gemini: fleshkarta, test, OCR, audio, chat)
- `app/apps/app/app/(app)/` — ilova sahifalari

---

## Loyiha haqida qisqacha

ilmmate **"yana bitta AI test generatori" emas** — bu o'qish *hamrohi*: har bir
o'quvchини VARK so'rovnomasи orqали profillaydi, materialни uning uslubига
moslaydi, nimada qiynalganini eslab qoladi va interval takrorlash (SM-2) bilan
mustahkamlaydi.

**Asosiy imkoniyatlar:**
- Universal yuklash (PDF, Word, PPTX, rasm+OCR, audio, YouTube)
- AI yordamida fleshkarta, test, mind-map, qisqacha, ELI5
- Suhbatdosh AI tutor
- VARK shaxsiylashtirish
- Gamifikatsiya (Nur tizimi, nishonlar, streak, reyting)
- Jamiyat (sinflar, hamrohlar, musobaqalar, kutubxona)
- Telegram bot integratsiyasi
- To'liq yorug'/qorong'u tema

**Texnologiyalar:** TypeScript, Next.js 15, React 19, tRPC v11, Drizzle ORM,
PostgreSQL (Supabase), Google Gemini, Cloudflare R2, Better-Auth, Turborepo.

To'liq tafsilot, ishga tushirish bo'yicha yo'riqnoma va yo'l xaritаси — [`app/README.md`](./app/README.md) faylida.

---

## Tez ishga tushirish

**Asosiy ilova:**
```bash
cd app
pnpm install
docker compose up -d
cp .env.example .env.local        # BETTER_AUTH_SECRET ni o'rnating
pnpm --filter @ilmmate/db db:push
pnpm dev --filter @ilmmate/app    # → http://localhost:3001
```

**Landing sahifa:**
```bash
cd landing
# index.html ni brauzerda oching (yoki oddiy server bilan)
python3 -m http.server 8080       # → http://localhost:8080
```

---

*ilmmate — har bir o'quvchи uchun shaxsiy o'qish hamrohi.*
