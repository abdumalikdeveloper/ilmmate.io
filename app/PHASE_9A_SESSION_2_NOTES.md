# Phase 9a — Community (Sessiya 2: Inson Kuzatuv + Activity Feed)

**Status:** Tugatildi.

10 sessiyalik community rejasidan 2-sessiya. Bu **social graph** poydevori
va activity feed.

---

## Yangi feature'lar

### 1. Follow/Unfollow tizimi
- Public profile'da **"Kuzatish"** tugma
- Asimmetrik — A B'ni kuzatishi B'ning A'ni kuzatishini talab qilmaydi
- O'zingizni kuzata olmaysiz
- Bir foydalanuvchini ko'p marta kuzata olmaysiz (UNIQUE INDEX)

### 2. Followers/Following ro'yxati
- `/u/[username]/followers` — bu user'ni kim kuzatadi
- `/u/[username]/following` — bu user kimni kuzatadi
- Public — auth talab qilmaydi

### 3. Activity Feed (`/feed`)
Kuzatadigan odamlarning yutuqlari xronologik ko'rinadi:
- **🌅 level_up** — "X yangi darajaga erishdi: Shu'la"
- **🏆 badge_unlock** — "X yangi yutuq: Kitobxon"
- **📚 material_publish** — "X yangi material ulashdi" + ko'rish linki
- **🔥 streak_milestone** — "X 30 kun ketma-ket o'rganmoqda"
- **◎ roadmap_complete** — "X 'Algebra DTM' rejasini yakunladi"

---

## Backend o'zgarishlar

### Yangi schema (`social.ts`)
- **`user_follow`** — followerId, followeeId, createdAt (UNIQUE pair index)
- **`activity_event`** — userId, kind, payload (JSONB), createdAt

### Yangi `followRouter` (`packages/api/src/routers/follow.ts`)
- `follow({username})` — idempotent
- `unfollow({username})`
- `getStatus({username})` — followersCount, followingCount, amFollowing, isSelf
- `listFollowers({username, limit?})` — public
- `listFollowing({username, limit?})` — public
- `getFeed({limit?})` — joriy user kuzatadiganlarning so'nggi N yutuqlari

### Yangi helper (`packages/api/src/activity-feed.ts`)
- `recordActivity(db, userId, kind, payload)` — fire-and-forget feed event

### Integratsiya joylari
Activity event quyidagi joylarda yoziladi:
1. **`review.submit`** — leveledUp bo'lsa, har yangi badge'da, streak milestone'da
2. **`library.publish`** — material kutubxonaga ulashilganda
3. **`roadmap.markDayComplete`** — reja yakunlanganda

---

## Frontend o'zgarishlar

### Yangi/o'zgartirilgan fayllar
```
apps/app/
├── app/
│   ├── (app)/feed/page.tsx                  [YANGI]
│   └── u/[username]/
│       ├── page.tsx                         [follow tugma + stats]
│       ├── followers/page.tsx               [YANGI]
│       └── following/page.tsx               [YANGI]
└── components/
    ├── follow-button.tsx                    [YANGI]
    └── app-header.tsx                       [Faollik linki]
```

### Public profile'da yangi
- Followers/Following count'lar (klikladi → ro'yxat)
- Follow/Unfollow tugma (faqat boshqa user'ning profilida)

---

## DB migration

```bash
pnpm --filter @ilmmate/db db:push
```

Yangi:
- 2 ta yangi jadval: `user_follow`, `activity_event`
- 5 ta yangi index

`y` bosing — xavfsiz (CREATE TABLE only).

---

## Ishga tushirish

```bash
cd ~/Desktop/ilmmate
# yangi fayllarni ko'chiring (zip'dan)

docker-compose up -d
pnpm install  # paket o'zgarmagan — tez bo'ladi
pnpm --filter @ilmmate/db db:push
pnpm dev --filter @ilmmate/app
```

---

## Sinash rejasi

### 1. Follow tizimi
**Sinov uchun 2 ta akkaunt kerak.**

1. Akkaunt A'da: bironta material yarating va publik qiling (yoki review qiling — level-up)
2. Akkaunt B (yangi incognito browser)'da: `/u/<A-username>` ga keling
3. "Kuzatish" tugmasini bosing → status: "Kuzatishni to'xtatish"
4. Sahifa: Followers 1, Following 0
5. A profil sahifasi: Followers 1
6. "Kuzatishni to'xtatish" → 0 ga qaytadi

### 2. Activity Feed
1. Akkaunt B'da: A'ni kuzatib qo'yganingizdan keyin
2. `/feed` ga keling (mobile menu: Faollik)
3. A'ning **kuzatishdan oldin** qilgan yutuqlari ko'rinmaydi (yangi event'lar uchun)
4. A'da: bironta material yuklang → publish qiling
5. B'da feed'ni yangilang — A'ning material publish event'i ko'rinadi
6. A'da review qiling → level-up bo'lsa, B feed'da ko'radi

### 3. Followers/Following sahifa
1. A profilida "Kuzatuvchi" count'ni bosing → `/u/<A>/followers`
2. B'ning kartochkasi ko'rinadi
3. Kartochkani bosing → B profili

---

## Cheklov / Diqqat

- **Eski yutuqlar feed'da ko'rinmaydi** — faqat ushbu sessiyadan keyin qilingan event'lar yoziladi (avvalgi level_up va badge unlock'lar uchun retroactive yo'q)
- **Sample retroactive script** keyingi sessiyada qo'shilishi mumkin
- Follow count cache yo'q — har query'da hisoblanadi. Kichik foydalanuvchi bazasi uchun yetadi
- Block/Mute funksiyalari yo'q (Phase 11)

---

## Keyingi sessiya

**Sessiya 3 — Class codes + jamoaviy leaderboard:**
- O'qituvchi yoki sinf rahbari 6-belgilik kod yaratadi
- O'quvchilar `/class/ABCDEF` ga kirib qo'shiladi
- Jamoa ichida alohida leaderboard
- O'qituvchi dashboard — o'quvchilar progressi
