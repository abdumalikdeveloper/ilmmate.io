# Social Auth — Google + Telegram Bot OTP

Bu hujjat ikki xil auth providerini sozlashni ko'rsatadi:

1. **Google OAuth** — Better-Auth ichida standart OAuth
2. **Telegram Bot OTP** — bot orqali avtomatik tasdiq

---

## 1. Google OAuth

### Google Cloud Console'da klient yaratish

1. https://console.cloud.google.com/ ga kiring
2. Yangi loyiha yarating: "ilmmate-auth"
3. **APIs & Services** → **OAuth consent screen** → External → "ilmmate" nomi → save
4. **APIs & Services** → **Credentials** → **+ CREATE CREDENTIALS** → **OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:3001`
   - Authorized redirect URIs: `http://localhost:3001/api/auth/callback/google`
5. Client ID + Secret'ni saqlang

### `.env.local`

```bash
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED="true"
```

---

## 2. Telegram Bot OTP

### Oqim

```
1. Foydalanuvchi "Telegram orqali kirish" tugmasini bosadi
2. Modal ochiladi → "Telegram botni ochish" tugmasi
3. Botda /start avtomatik bosiladi (deep link bilan)
4. Bot: "Tasdiqlandi ✅"
5. Sayt avtomatik /dashboard ga yo'naltiradi
```

Bot **kod yubormaydi** — chunki sayt webhook orqali to'g'ridan-to'g'ri biladi foydalanuvchi botni ochganini. Bu **eng tezkor** UX.

### Telegram'da bot yaratish

1. Telegram'da [@BotFather](https://t.me/BotFather) ga `/newbot`
2. Bot nomi: `ilmmate dev` (yoki istalgan)
3. Bot username: `ilmmate_dev_bot` (`_bot` bilan tugashi shart)
4. **Token oling** — `123456789:ABC...` ko'rinishida

### `.env.local`'ga qo'shing

```bash
NEXT_PUBLIC_TELEGRAM_AUTH_ENABLED="true"
TELEGRAM_BOT_TOKEN="123456789:ABC..."
TELEGRAM_BOT_USERNAME="ilmmate_dev_bot"
TELEGRAM_WEBHOOK_SECRET="..."
```

`TELEGRAM_WEBHOOK_SECRET` uchun random hex generatsiya qiling:

```bash
openssl rand -hex 32
```

Natijani `TELEGRAM_WEBHOOK_SECRET` qiymatiga qo'ying.

### Webhook ulash — local dev uchun ngrok kerak

Telegram webhook **public URL** talab qiladi. Local uchun ngrok ishlatamiz.

```bash
# Yangi terminal — ngrok
ngrok http --domain=YOUR-DOMAIN.ngrok-free.app 3001

# Boshqa terminal — webhook set
cd ~/Desktop/ilmmate
pnpm tg:webhook:set https://YOUR-DOMAIN.ngrok-free.app
```

Natija:
```
setWebhook → {
  "ok": true,
  "result": true,
  "description": "Webhook was set"
}
Webhook URL: https://YOUR-DOMAIN.ngrok-free.app/api/telegram/webhook
```

Tekshirish:
```bash
pnpm tg:webhook:info
```

### Diqqat — ngrok endi sizga login UI'ni emas, faqat webhook'ni o'tkazadi

Foydalanuvchi haligacha `localhost:3001` orqali login'ga kiradi. Lekin bot Telegram'dan webhook'ni ngrok orqali sizning local server'ingizga yetkazib beradi. Demak:

| Sayt URL | Webhook URL |
|---|---|
| `http://localhost:3001/login` (siz brauzerda) | `https://abc.ngrok.io/api/telegram/webhook` (Telegram'dan) |

Webhook'ni o'chirish (kerak bo'lsa):

```bash
pnpm tg:webhook:delete
```

### Production'da

Webhook'ni production URL'ga sozlang:

```bash
pnpm tg:webhook:set https://app.ilmmate.io
```

ngrok kerak emas, chunki haqiqiy domain bor.

---

## 3. Xavfsizlik

### Google OAuth
- Better-Auth standart PKCE flow
- `accountLinking` faqat verified email'lar uchun

### Telegram Bot OTP
- Webhook `X-Telegram-Bot-Api-Secret-Token` header'i orqali tasdiqlanadi
- 10 daqiqalik freshness — eski request'lar inkor qilinadi
- `timingSafeEqual` — timing attack himoyasi
- Bot token faqat serverda

---

## 4. Telegram'da email yo'q — qanday hal qilamiz

Telegram email bermaydi. Biz sintetik email yaratamiz:
```
tg_<telegram_id>@telegram.local
```

Foydalanuvchi keyinroq profilida haqiqiy email qo'shishi mumkin.

---

## 5. Username avtomatik yaratish

OAuth/Telegram orqali kelgan foydalanuvchida username yo'q. Biz avtomatik yaratamiz:

1. Telegram username bo'lsa — uni
2. First name'dan slug
3. `tg_<id>` (oxirgi variant)

Conflict bo'lsa raqam qo'shiladi (`malik1`, `malik2`, ...).
