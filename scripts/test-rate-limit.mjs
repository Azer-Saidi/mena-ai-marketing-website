/**
 * Burst-test AI route rate limits against a running dev server.
 * Loads Supabase server configuration from .env.local for status display only.
 *
 * Usage: node scripts/test-rate-limit.mjs [post|reply] [count]
 */

import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const envPath = resolve(process.cwd(), '.env.local')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
    if (!(key in process.env)) process.env[key] = value
  }
}

const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'
const route = process.argv[2] === 'reply' ? 'generate-reply' : 'generate-post'
const count = Number(process.argv[3]) || 35
const endpoint = `${baseUrl}/api/${route}`

const body =
  route === 'generate-reply'
    ? { customerMessage: 'Rate limit test message', tone: 'Friendly', language: 'English', count: 1 }
    : { topic: 'Rate limit test', platform: 'Instagram', tone: 'Friendly', language: 'English' }

const hasSupabaseRateLimit = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
)

async function hitOnce(i) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  return {
    i,
    status: response.status,
    retryAfter: response.headers.get('retry-after'),
    error: data.error ?? null,
  }
}

async function main() {
  console.log(`Testing ${endpoint}`)
  console.log(`Supabase rate limiter configured: ${hasSupabaseRateLimit ? 'yes' : 'no'}`)
  console.log(`Sending ${count} rapid requests...\n`)

  const results = []
  for (let i = 1; i <= count; i++) {
    results.push(await hitOnce(i))
  }

  for (const r of results) {
    const tag = r.status === 429 ? 'RATE LIMITED' : r.status
    console.log(
      `#${r.i} → ${tag}${r.retryAfter ? ` (Retry-After: ${r.retryAfter}s)` : ''}${r.error ? ` | ${r.error}` : ''}`,
    )
  }

  const byStatus = results.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1
    return acc
  }, {})

  console.log('\nSummary:', byStatus)

  const rateLimited = results.filter(
    (r) => r.status === 429 && r.error?.startsWith('Too many requests'),
  )

  if (rateLimited.length > 0) {
    console.log(`\nPASS: ${rateLimited.length} request(s) rate-limited with Retry-After.`)
    process.exit(0)
  }

  if (!hasSupabaseRateLimit) {
    console.log('\nNo 429s — Supabase service role configuration is missing or server was not restarted.')
    process.exit(1)
  }

  console.log('\nNo burst 429 yet. Try more requests or sign in to test the 5/min user limit.')
  process.exit(1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
