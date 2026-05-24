/**
 * In-app notifications helper.
 *
 * Creates `notification` rows for various events. All functions are
 * best-effort and never throw into the caller — a failed notification must
 * not break the underlying action (sending a DM, unlocking a badge, etc.).
 */

import { type Db } from '@ilmmate/db'
import { notification } from '@ilmmate/db/schema'

type NotificationType =
  | 'dm'
  | 'buddy'
  | 'badge'
  | 'level'
  | 'qa_answer'
  | 'qa_question'
  | 'follow'

/** Core insert. Best-effort. */
export async function createNotification(
  db: Db,
  args: {
    userId: string
    type: NotificationType
    message: string
    link?: string
    data?: Record<string, unknown>
  },
): Promise<void> {
  try {
    await db.insert(notification).values({
      userId: args.userId,
      type: args.type,
      message: args.message,
      link: args.link ?? null,
      data: args.data ?? null,
    })
  } catch (err) {
    console.error('[createNotification]', args.type, err)
  }
}

// ─── Event-specific builders ───

export async function notifyDmInApp(
  db: Db,
  toUserId: string,
  fromUserId: string,
): Promise<void> {
  const { user } = await import('@ilmmate/db/schema')
  const { eq } = await import('@ilmmate/db')
  const sender = await db.query.user.findFirst({
    where: eq(user.id, fromUserId),
    columns: { username: true, name: true },
  })
  const fromUsername = sender?.username ?? sender?.name ?? 'Kimdir'
  await createNotification(db, {
    userId: toUserId,
    type: 'dm',
    message: `${fromUsername} sizga xabar yozdi`,
    link: '/messages',
    data: { fromUsername },
  })
}

export async function notifyBuddyInApp(
  db: Db,
  toUserId: string,
  fromUsername: string,
): Promise<void> {
  await createNotification(db, {
    userId: toUserId,
    type: 'buddy',
    message: `${fromUsername} sizni hamroh sifatida qo'shdi`,
    link: '/buddies',
    data: { fromUsername },
  })
}

export async function notifyBadgeInApp(
  db: Db,
  userId: string,
  badgeName: string,
): Promise<void> {
  await createNotification(db, {
    userId,
    type: 'badge',
    message: `Yangi nishon: ${badgeName}`,
    link: '/dashboard',
    data: { badgeName },
  })
}

export async function notifyLevelInApp(
  db: Db,
  userId: string,
  levelName: string,
): Promise<void> {
  await createNotification(db, {
    userId,
    type: 'level',
    message: `Yangi daraja: ${levelName}`,
    link: '/dashboard',
    data: { levelName },
  })
}

export async function notifyQaAnswerInApp(
  db: Db,
  toUserId: string,
  fromUsername: string,
  documentId: string,
): Promise<void> {
  await createNotification(db, {
    userId: toUserId,
    type: 'qa_answer',
    message: `${fromUsername} savolingizga javob berdi`,
    link: `/materials/${documentId}`,
    data: { fromUsername, documentId },
  })
}

export async function notifyFollowInApp(
  db: Db,
  toUserId: string,
  fromUsername: string,
): Promise<void> {
  await createNotification(db, {
    userId: toUserId,
    type: 'follow',
    message: `${fromUsername} sizni kuzatishni boshladi`,
    link: `/u/${fromUsername}`,
    data: { fromUsername },
  })
}
