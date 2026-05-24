/**
 * Root tRPC router. The single import surface for the API.
 *
 * Mounted at /api/trpc/[trpc] in apps/app — every client request flows
 * through here.
 */

import { router } from './trpc'
import { authRouter } from './routers/auth'
import { varkRouter } from './routers/vark'
import { userRouter } from './routers/user'
import { systemRouter } from './routers/system'
import { documentRouter } from './routers/document'
import { reviewRouter } from './routers/review'
import { quizRouter } from './routers/quiz'
import { statsRouter } from './routers/stats'
import { noteRouter } from './routers/note'
import { mindMapRouter } from './routers/mindmap'
import { nurRouter } from './routers/nur'
import { socialRouter } from './routers/social'
import { aiRouter } from './routers/ai'
import { roadmapRouter } from './routers/roadmap'
import { mistakeRouter } from './routers/mistake'
import { savedRouter } from './routers/saved'
import { libraryRouter } from './routers/library'
import { followRouter } from './routers/follow'
import { classRouter } from './routers/class'
import { ratingRouter } from './routers/rating'
import { statusRouter } from './routers/status'
import { streakBuddyRouter } from './routers/streak-buddy'
import { qaRouter } from './routers/qa'
import { challengeRouter } from './routers/challenge'
import { buddyRouter } from './routers/buddy'
import { chatRouter } from './routers/chat'
import { notificationRouter } from './routers/notification'

export const appRouter = router({
  auth: authRouter,
  vark: varkRouter,
  user: userRouter,
  system: systemRouter,
  document: documentRouter,
  review: reviewRouter,
  quiz: quizRouter,
  stats: statsRouter,
  note: noteRouter,
  mindMap: mindMapRouter,
  nur: nurRouter,
  social: socialRouter,
  ai: aiRouter,
  roadmap: roadmapRouter,
  mistake: mistakeRouter,
  saved: savedRouter,
  library: libraryRouter,
  follow: followRouter,
  class: classRouter,
  rating: ratingRouter,
  status: statusRouter,
  streakBuddy: streakBuddyRouter,
  qa: qaRouter,
  challenge: challengeRouter,
  buddy: buddyRouter,
  chat: chatRouter,
  notification: notificationRouter,
})

export type AppRouter = typeof appRouter
