/**
 * Tier limits seed — DECISIONS.md §10.
 *
 * Free tier limits (Month 1 launch). Premium activates Month 2 with -1 = unlimited.
 *
 * These rows are upserted on every seed run, so adjusting numbers + re-running
 * `db:seed` is safe (won't duplicate rows, but will overwrite).
 *
 * `feature` keys match the `feature` argument used by the rate limiter
 * throughout the API layer — keep them in sync.
 */

export const tierLimits = [
  // ─── Free tier ───
  // AI generation features (heavy)
  { tier: 'free', feature: 'flashcards', dailyLimit: 5, monthlyLimit: 100 },
  { tier: 'free', feature: 'quizzes', dailyLimit: 5, monthlyLimit: 100 },
  { tier: 'free', feature: 'summaries', dailyLimit: 5, monthlyLimit: 100 },
  { tier: 'free', feature: 'mind_maps', dailyLimit: 3, monthlyLimit: 50 },
  { tier: 'free', feature: 'roadmaps', dailyLimit: 2, monthlyLimit: 20 },
  { tier: 'free', feature: 'weakness_analysis', dailyLimit: 2, monthlyLimit: 20 },
  { tier: 'free', feature: 'eli5', dailyLimit: 10, monthlyLimit: 200 },
  // Upload / processing features
  { tier: 'free', feature: 'file_upload', dailyLimit: 10, monthlyLimit: 200 },
  // Audio/video processing — minutes per day/month
  { tier: 'free', feature: 'audio_video_minutes', dailyLimit: 30, monthlyLimit: 600 },

  // ─── Premium tier (Month 2+) ───
  // -1 = unlimited (sentinel value checked by rate limiter)
  { tier: 'premium', feature: 'flashcards', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'quizzes', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'summaries', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'mind_maps', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'roadmaps', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'weakness_analysis', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'eli5', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'file_upload', dailyLimit: -1, monthlyLimit: -1 },
  { tier: 'premium', feature: 'audio_video_minutes', dailyLimit: -1, monthlyLimit: -1 },
] as const
