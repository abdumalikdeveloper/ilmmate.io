/**
 * Feature flags seed.
 *
 * Initial flag state for fresh databases. Flags are mutated at runtime via
 * admin UI (Phase 6+) — seeds only set defaults on first install.
 *
 * Per DECISIONS.md §0:
 *  - premium_enabled: false (Month 1 free-only)
 *  - public_limits_visible: false (hidden free-tier limits)
 */

export const featureFlags = [
  {
    name: 'premium_enabled',
    enabled: false,
    description: 'Master switch for premium tier signup and billing. Flips Month 2.',
    conditionsJson: {},
  },
  {
    name: 'public_limits_visible',
    enabled: false,
    description:
      "Whether free-tier rate limits show explicit '5/day' numbers. NEXT_PUBLIC_LIMITS_VISIBLE env mirrors this client-side.",
    conditionsJson: {},
  },
  {
    name: 'oauth_google',
    enabled: false,
    description: 'Google OAuth signup/login. Disabled in Phase 3 v1.',
    conditionsJson: {},
  },
  {
    name: 'oauth_telegram',
    enabled: false,
    description: 'Telegram login widget. Disabled in Phase 3 v1.',
    conditionsJson: {},
  },
  {
    name: 'ai_generation_global',
    enabled: true,
    description:
      'Global kill switch for all AI generation features. Set to false in emergencies (cost overrun, model outage).',
    conditionsJson: {},
  },
  {
    name: 'social_features',
    enabled: false,
    description: 'Friend requests, study groups, rooms. Off until Phase 6.',
    conditionsJson: {},
  },
] as const
