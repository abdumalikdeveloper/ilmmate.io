# Phase 9c — Social Auth (Google + Telegram)

## Yangi xususiyatlar

- **Google OAuth** — Better-Auth ichida, "Google bilan kirish" tugmasi
- **Telegram Login Widget** — custom flow, "Log in with Telegram" tugmasi
- Avtomatik username yaratish (OAuth user'larga)
- Brand stilida sotsial tugmalar
- "yoki" ajratuvchi divider

## Yangi fayllar

- `packages/auth/src/server.ts` — OAuth providers + DB hooks (qayta yozildi)
- `packages/auth/src/telegram.ts` — Telegram signature verification + session
- `apps/app/app/api/auth/telegram/callback/route.ts` — Telegram callback
- `apps/app/components/google-signin-button.tsx` — brand Google tugmasi
- `apps/app/components/telegram-login-button.tsx` — Telegram widget embed
- `apps/app/components/social-auth-section.tsx` — login/signup'da bir butun blok
- `docs/auth-social-setup.md` — sozlash bo'yicha qadamlar

## O'zgartirilgan

- `apps/app/app/(auth)/login/page.tsx` — SocialAuthSection ulandi
- `apps/app/app/(auth)/signup/page.tsx` — SocialAuthSection ulandi
- `packages/env/src/client.ts` — yangi PUBLIC env vars
- `packages/auth/package.json` — `./telegram` export
- `.env.example` — yangi sozlamalar
- `packages/db/...` — o'zgartirish yo'q (mavjud schema yetarli)

## DB migration

**Yo'q!** Mavjud `user`, `account`, `session` tablitsalari yetarli.
Better-Auth yangi providerlar uchun shu jadvallarni ishlatadi.

## .env.local'ga qo'shing

```bash
# Google
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED="true"

# Telegram
TELEGRAM_BOT_TOKEN="..."
TELEGRAM_BOT_USERNAME="ilmmate_dev_bot"
NEXT_PUBLIC_TELEGRAM_BOT_USERNAME="ilmmate_dev_bot"
```

Batafsil sozlash uchun `docs/auth-social-setup.md` ga qarang.

## Sinash

1. `.env.local` ga yuqoridagi qiymatlarni qo'shing
2. `pnpm dev --filter @ilmmate/app`
3. `/login` ga kiring — Google va/yoki Telegram tugmasi ko'rinishi kerak
4. Birinchi marta Google bilan kirish:
   - Google login → /dashboard
   - Profil bo'limida avtomatik yaratilgan username ko'rinadi
5. Telegram orqali kirish:
   - Telegram tugmasi → popup → tasdiqlash
   - /dashboard'ga qaytadi
   - Profil bo'limida `@telegram_username` yoki `tg_<id>`

## Xavfsizlik

- Telegram HMAC-SHA256 imzo har callback'da tekshiriladi
- 10 daqiqalik freshness — eski payload'lar inkor
- `timingSafeEqual` — timing-attack himoyasi
- Bot token faqat serverda
- Google OAuth — standart Better-Auth flow (PKCE)

## Kelajakda

- [ ] Mavjud email user'ni Google/Telegram bilan ulash (account linking)
- [ ] Telegram user'ga real email qo'shish
- [ ] Apple Sign-in
- [ ] Magic link (passwordless email)
