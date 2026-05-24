# Phase 3 Block B — Backend infrastructure

**Status:** Complete. Block C (auth pages + VARK onboarding UI) is next.

## What landed

4 ta yangi paket + tRPC integration apps/app'da:

- **`packages/env`** — `@t3-oss/env-nextjs` + Zod, build-time validation
- **`packages/db`** — Drizzle ORM, 7 ta schema domain (auth/vark/content/learning/social/gamification/system), seed data
- **`packages/auth`** — Better-Auth server + React client
- **`packages/api`** — tRPC v11 router (auth, vark, user, system) + Upstash rate limiter

Plus:

- `docker-compose.yml` — lokal pgvector Postgres
- `apps/app/app/api/auth/[...all]/route.ts` — Better-Auth catch-all
- `apps/app/app/api/trpc/[trpc]/route.ts` — tRPC fetch handler
- `apps/app/app/providers.tsx` — TRPCProvider + QueryClient + Toaster
- `apps/app/lib/{trpc,auth-client}.ts` — client setups
- `.env.example` — Phase 3 dev-tuned defaults

## Schema highlights

### Auth (Better-Auth conventions)
- `user`, `session`, `account`, `verification` — singular table names
- `user` table extended with: `username` (unique), `learningStyleJson` (V/A/R/K), `primarySubject`, `tier`, `nurBalance`, `lastActiveAt`

### VARK
- `vark_question` — seeded, 20 questions, multi-select options typed
- `vark_attempt` — scoring result with `dominant` field

### Other domains
- Content: `document`, `document_chunk` (pgvector column added later via raw SQL)
- Learning: `flashcard` (SM-2), `quiz`, `mind_map`, `note`, `mistake_entry`, `formula_entry`
- Social: `friendship` (canonical sort), `study_group`, `study_room`, `message`
- Gamification: `nur_transaction` (ledger), `streak`, `badge`, `user_badge`
- System: `tier_limit`, `feature_flag`, `ai_cache`, `ai_usage`, `roadmap`

## tRPC routers exposed

```
appRouter
├── auth
│   ├── me (protected)
│   ├── checkUsernameAvailable (public)
│   └── updateUsername (protected)
├── vark
│   ├── getQuestions (public)
│   ├── submitAttempt (public, scores V/A/R/K)
│   └── getMyResult (protected)
├── user
│   ├── setPrimarySubject (protected)
│   └── completeOnboarding (protected)
└── system
    ├── getFeatureFlags (public)
    └── getTierLimits (public)
```

## Run instructions

```bash
# 1. Start local Postgres (pgvector image)
docker-compose up -d

# 2. Copy env file and generate the auth secret
cp .env.example .env.local
# Edit .env.local — set BETTER_AUTH_SECRET via:
#   openssl rand -base64 32

# 3. Install deps (new packages added)
pnpm install

# 4. Push schema (no migration files yet — uses db:push for dev)
pnpm --filter @ilmmate/db db:push

# 5. Seed (20 VARK questions, tier limits, feature flags)
pnpm --filter @ilmmate/db db:seed

# 6. Run the app
pnpm dev --filter @ilmmate/app
# → http://localhost:3001
```

## Verify locally

- `curl http://localhost:3001/api/trpc/system.getFeatureFlags?batch=1&input=%7B%220%22%3A%7B%22json%22%3Anull%7D%7D` should return JSON with feature flags
- `curl http://localhost:3001/api/auth/list-sessions` should return Better-Auth's catch-all response (200)
- `pnpm --filter @ilmmate/db db:studio` opens Drizzle Studio for browsing tables

## Known gaps (intentional, addressed in Block C / Phase 5)

- No auth pages yet (signup/login/forgot) — Block C
- No VARK onboarding pages — Block C
- pgvector column on `document_chunk` is deferred until Phase 5 ingestion lands
- Rate limiter is no-op locally (Upstash unset) — production must configure
- Resend not wired — password reset emails log to console
- Drizzle migrations folder has only the pgvector setup; first `db:push` creates tables. Convert to migrations in Phase 4.

## What's in this zip

All previous Phase 1 + 2 + 3 Block A files **plus** everything listed above. The zip is the full monorepo, not a delta.

## Next: Block C

Block C builds the user-facing pages that consume this backend:
- `/signup` — Better-Auth `signUp.email()` + username availability check via tRPC
- `/login` — `signIn.email()`
- `/forgot-password` — `forgetPassword()`
- `/onboarding/welcome` → `/onboarding/vark` → `/onboarding/result` → `/onboarding/subject` → `/dashboard` (stub)
- Plus middleware to gate routes by session presence
