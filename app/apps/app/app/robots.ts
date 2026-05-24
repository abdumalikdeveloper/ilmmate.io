import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        // Only public profiles are crawlable
        allow: ['/u/'],
        disallow: [
          '/',
          '/api/',
          '/_next/',
          '/dashboard',
          '/materials',
          '/today',
          '/quiz',
          '/profile',
          '/leaderboard',
          '/onboarding',
        ],
      },
    ],
  }
}
