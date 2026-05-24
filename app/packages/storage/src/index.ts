/**
 * R2 storage client.
 *
 * Cloudflare R2 is S3-compatible, so we use AWS SDK's S3 client pointed
 * at R2's endpoint. The flow for uploads:
 *
 *   1. Server creates a presigned PUT URL (valid for 5 minutes)
 *   2. Client uploads directly to R2 using that URL — no proxying
 *   3. Server stores the resulting object key in the database
 *
 * This pattern avoids routing user uploads through our Next.js server,
 * which would be expensive (CPU + bandwidth) and slow.
 *
 * For downloads, we create presigned GET URLs that expire in 1 hour.
 */

import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { nanoid } from 'nanoid'
import { serverEnv } from '@ilmmate/env/server'

// Cloudflare R2 endpoint format
const r2Endpoint = serverEnv.R2_ACCOUNT_ID
  ? `https://${serverEnv.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
  : ''

export const r2Client = new S3Client({
  region: 'auto', // R2 doesn't use regions, but SDK requires this
  endpoint: r2Endpoint || undefined,
  credentials: {
    accessKeyId: serverEnv.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: serverEnv.R2_SECRET_ACCESS_KEY ?? '',
  },
})

const bucketName = serverEnv.R2_BUCKET_NAME

/** Defensive: throw a clear error if R2 isn't configured yet. */
function assertR2Configured(): void {
  if (!serverEnv.R2_ACCOUNT_ID || !serverEnv.R2_ACCESS_KEY_ID || !serverEnv.R2_SECRET_ACCESS_KEY) {
    throw new Error(
      'R2 storage sozlanmagan. .env.local fayliga R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY qo\'shing.',
    )
  }
}

// ─── Object key generation ───

/**
 * Generate a unique object key for a new upload.
 *
 * Format: `user_{userId}/{nanoid}.{ext}`
 * Example: `user_abc123/k4m9zX2yP.pdf`
 *
 * Per-user prefix lets us list/delete a user's files easily and adds a
 * weak isolation layer if R2 ACLs are ever misconfigured.
 */
export function generateObjectKey(userId: string, filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? 'bin'
  const id = nanoid(12)
  return `user_${userId}/${id}.${ext}`
}

// ─── Presigned URLs ───

/**
 * Create a presigned PUT URL that the client can use to upload a file
 * directly to R2. Valid for 5 minutes.
 */
export async function createUploadUrl(args: {
  key: string
  contentType: string
}): Promise<string> {
  assertR2Configured()
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: args.key,
    ContentType: args.contentType,
  })
  return getSignedUrl(r2Client, command, { expiresIn: 300 }) // 5 min
}

/**
 * Create a presigned GET URL for downloading/viewing a file.
 * Valid for 1 hour (good for PDF viewers, image previews, etc).
 */
export async function createDownloadUrl(key: string): Promise<string> {
  assertR2Configured()
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  })
  return getSignedUrl(r2Client, command, { expiresIn: 3600 }) // 1 hour
}

// ─── Direct operations (server-side) ───

/**
 * Delete an object. Used when a user deletes a document.
 */
export async function deleteObject(key: string): Promise<void> {
  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    }),
  )
}

/**
 * Fetch an object as a Buffer for server-side processing.
 * Used by text extraction (Block B).
 */
export async function fetchObject(key: string): Promise<Buffer> {
  const response = await r2Client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    }),
  )
  const stream = response.Body
  if (!stream) throw new Error(`Object ${key} has no body`)

  // Stream to Buffer
  const chunks: Uint8Array[] = []
  // @ts-expect-error — AWS SDK typing is loose here
  for await (const chunk of stream) {
    chunks.push(chunk as Uint8Array)
  }
  return Buffer.concat(chunks)
}

/** Upload a buffer directly to R2 (server-side, e.g. Telegram bot files). */
export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  await r2Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  )
}

// ─── Constants ───

/**
 * Allowed file types for upload. Validated both on the client (UI feedback)
 * and on the server (createUploadUrl). MIME type + max size.
 */
export const ALLOWED_FILE_TYPES = {
  'application/pdf': { ext: 'pdf', maxSizeMb: 50, label: 'PDF' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: 'docx',
    maxSizeMb: 25,
    label: 'Word',
  },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    ext: 'pptx',
    maxSizeMb: 40,
    label: 'PowerPoint',
  },
  'image/png': { ext: 'png', maxSizeMb: 15, label: 'PNG rasm' },
  'image/jpeg': { ext: 'jpg', maxSizeMb: 15, label: 'JPG rasm' },
  'image/webp': { ext: 'webp', maxSizeMb: 15, label: 'WebP rasm' },
  'audio/mpeg': { ext: 'mp3', maxSizeMb: 50, label: 'MP3 audio' },
  'audio/wav': { ext: 'wav', maxSizeMb: 50, label: 'WAV audio' },
  'audio/mp4': { ext: 'm4a', maxSizeMb: 50, label: 'M4A audio' },
  'audio/ogg': { ext: 'ogg', maxSizeMb: 50, label: 'OGG audio' },
  'audio/webm': { ext: 'weba', maxSizeMb: 50, label: 'WebM audio' },
} as const

export type AllowedMimeType = keyof typeof ALLOWED_FILE_TYPES
