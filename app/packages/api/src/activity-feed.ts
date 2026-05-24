/**
 * Activity event helper — records notable user actions for the social feed.
 *
 * Fire-and-forget: every recording should be wrapped in `void ... .catch()`
 * by callers, so feed writes never block the action itself.
 *
 * Kinds:
 *   'level_up'         — { level: 'shu\'la', oldLevel: 'uchqun' }
 *   'badge_unlock'     — { badgeId: 'first-100-cards', name, icon, tier }
 *   'material_publish' — { documentId, title, subject }
 *   'streak_milestone' — { days: 30 }
 *   'roadmap_complete' — { roadmapId, title, durationDays }
 */

import { activityEvent } from '@ilmmate/db/schema'
import type { Db } from '@ilmmate/db'

export type ActivityKind =
  | 'level_up'
  | 'badge_unlock'
  | 'material_publish'
  | 'streak_milestone'
  | 'roadmap_complete'

export async function recordActivity(
  db: Db,
  userId: string,
  kind: ActivityKind,
  payload: Record<string, unknown>,
): Promise<void> {
  await db.insert(activityEvent).values({
    userId,
    kind,
    payload,
  })
}
