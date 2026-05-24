# Phase 9c v2 — Telegram Bot OTP Auth (qayta yozildi)

## O'zgartirish sababi

Avvalgi versiya **Telegram Login Widget**'ni ishlatardi — bu BotFather'da haqiqiy domain talab qiladi (`localhost` ham, `127.0.0.1` ham qabul qilinmaydi). Sinash uchun ngrok kerak edi.

Yangi versiya **Telegram bot orqali OTP** — endi:
- Foydalanuvchi tugma bosadi → modal ochiladi → "Botni ochish" tugmasini bosadi
- Telegram'da bot `/start` ni avtomatik qabul qiladi
- Bot "Tasdiqlandi ✅" yozadi
- Sayt avtomatik `/dashboard`'ga yo'naltiradi

## Texnik oqim

```
1. Browser → POST /api/auth/telegram/start
   ← { requestId, code, deepLink }

2. Browser → poll /api/auth/telegram/status?requestId=...
   (har 2 sekundda)

3. Foydalanuvchi deep link orqali botga o'tadi → /start login_<requestId>
   Telegram → webhook → POST /api/telegram/webhook
   Backend: handleTelegramStart() → user yaratiladi/topiladi
   → telegram_login_request.verified_user_id ga yoziladi

4. Browser polling 'verified' ko'radi
   → POST /api/auth/telegram/consume → session cookie set
   → router.replace('/dashboard')
```

## Yangi fayllar

- `packages/db/src/schema/telegram.ts` — 2 ta jadval
- `packages/auth/src/telegram.ts` — auth logikasi
- `apps/app/app/api/auth/telegram/start/route.ts`
- `apps/app/app/api/auth/telegram/status/route.ts`
- `apps/app/app/api/auth/telegram/consume/route.ts`
- `apps/app/app/api/telegram/webhook/route.ts`
- `apps/app/components/telegram-otp-modal.tsx`
- `apps/app/components/telegram-login-button.tsx` (qayta yozildi)
- `scripts/telegram-webhook.ts`

## DB migration kerak!

2 ta yangi jadval qo'shildi: `telegram_login_request`, `telegram_account`.

```bash
cd ~/Desktop/ilmmate
pnpm --filter @ilmmate/db db:push
```

Yoki Drizzle drop'lar uchun:
```bash
pnpm --filter @ilmmate/db db:push --force
```

## Sozlash

### 1. `.env.local`'da yangi qator(lar)

`NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` ni o'chiring (eskirgan).

Quyidagilarni qo'shing:

```bash
NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED="true"
TELEGRAM_BOT_TOKEN="123456789:ABC..."
TELEGRAM_BOT_USERNAME="ilmmate_dev_bot"
TELEGRAM_WEBHOOK_SECRET="hex-string-from-openssl"
```

Webhook secret:
```bash
openssl rand -hex 32
```

### 2. ngrok kerak (local dev uchun)

Telegram webhook public URL talab qiladi. Faqat sinash uchun:

```bash
# Terminal 1 — dev
pnpm dev --filter @ilmmate/app

# Terminal 2 — ngrok
ngrok http --domain=YOUR-DOMAIN.ngrok-free.app 3001
```

### 3. Webhook ulash

```bash
pnpm tg:webhook:set https://YOUR-DOMAIN.ngrok-free.app
```

Natija: `setWebhook → { "ok": true }` chiqsa to'g'ri.

Tekshirish: `pnpm tg:webhook:info`

### 4. Sinash

`http://localhost:3001/login` ga kiring (`127.0.0.1` ham bo'ladi).
"Telegram orqali kirish" tugmasini bosing → modal → "Telegram botni ochish" → bot → tasdiqlandi → /dashboard.

## Avvalgi widget'dan farqi

| Element | Widget (eski) | Bot OTP (yangi) |
|---|---|---|
| BotFather domain shart | ✅ haqiqiy TLD | ❌ kerak emas |
| Domain BotFather | localhost rad qilinadi | hech narsa sozlanmaydi |
| Web UI sozlash | iframe widget | to'liq brand modal |
| Mobile UX | iframe popup | nativ bot opening |
| Webhook | yo'q | kerak (ngrok local'da) |
| Code-based fallback | yo'q | kelajakda mumkin |

## Production'da

- Webhook URL: `https://app.ilmmate.io/api/telegram/webhook`
- Alohida production bot (`ilmmate_bot`)
- ngrok kerak emas

## Bug fix sifat

- ✅ `account_not_linked` xatosi — Google `accountLinking.trustedProviders` orqali tuzatildi
- ✅ Telegram domain muammosi — bot OTP'ga o'tildi
