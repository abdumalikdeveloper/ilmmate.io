#!/usr/bin/env node
/**
 * Register or inspect Telegram bot webhook.
 *
 * Usage:
 *   pnpm tg:webhook:set https://abc.ngrok-free.app
 *   pnpm tg:webhook:info
 *   pnpm tg:webhook:delete
 *
 * Reads TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET from .env.local.
 */

import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Minimal .env.local parser (no deps)
function loadEnvLocal() {
  const path = resolve(__dirname, '../.env.local')
  if (!existsSync(path)) return
  const content = readFileSync(path, 'utf8')
  for (const line of content.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m) continue
    const [, key, rawValue] = m
    if (process.env[key!]) continue
    let v = rawValue!.trim()
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1)
    }
    process.env[key!] = v
  }
}

loadEnvLocal()

const TOKEN = process.env.TELEGRAM_BOT_TOKEN
const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET

if (!TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN not found in .env.local')
  process.exit(1)
}

const TELEGRAM_API = `https://api.telegram.org/bot${TOKEN}`

const command = process.argv[2]
const arg = process.argv[3]

async function call(method: string, params: Record<string, string> = {}) {
  const url = new URL(`${TELEGRAM_API}/${method}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const res = await fetch(url.toString())
  const body = await res.json()
  return body
}

async function main() {
  if (command === 'info') {
    const info = await call('getWebhookInfo')
    console.log(JSON.stringify(info, null, 2))
    return
  }

  if (command === 'delete') {
    const res = await call('deleteWebhook', { drop_pending_updates: 'true' })
    console.log(JSON.stringify(res, null, 2))
    return
  }

  if (command === 'set') {
    if (!arg) {
      console.error('Usage: pnpm tg:webhook:set <publicBaseUrl>')
      console.error('  Example: pnpm tg:webhook:set https://abc.ngrok-free.app')
      process.exit(1)
    }
    if (!SECRET) {
      console.error('TELEGRAM_WEBHOOK_SECRET not set in .env.local')
      console.error('  Generate one: openssl rand -hex 32')
      process.exit(1)
    }
    const webhookUrl = `${arg.replace(/\/$/, '')}/api/telegram/webhook`
    const res = await call('setWebhook', {
      url: webhookUrl,
      secret_token: SECRET,
      drop_pending_updates: 'true',
    })
    console.log('setWebhook →', JSON.stringify(res, null, 2))
    console.log('\nWebhook URL:', webhookUrl)
    return
  }

  console.error(
    `Unknown command: ${command}\nUsage:\n  pnpm tg:webhook:set <url>\n  pnpm tg:webhook:info\n  pnpm tg:webhook:delete`,
  )
  process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
