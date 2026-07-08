import { createHash } from 'crypto'
import { NextResponse } from 'next/server'
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/admin'
import {
  findUserIdBySyncToken,
  getDefaultCurrencyForUser,
  syncProductsForUser,
  validateSyncPayload,
} from '@/lib/products/sync'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceSyncTokenRateLimit } from '@/lib/rate-limit'

type ProductSyncRequest = {
  sync_token?: string
  products?: unknown
}

export function hashSyncToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured || !isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 })
  }

  const ipRateLimit = await enforceIpRateLimit(request, 'productsSync')
  if (ipRateLimit) return ipRateLimit

  let body: ProductSyncRequest
  try {
    body = (await request.json()) as ProductSyncRequest
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const syncToken = body.sync_token?.trim()
  if (!syncToken) {
    return NextResponse.json({ error: 'sync_token is required.' }, { status: 401 })
  }

  const tokenRateLimit = await enforceSyncTokenRateLimit(hashSyncToken(syncToken))
  if (tokenRateLimit) return tokenRateLimit

  const validation = validateSyncPayload(body.products)
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 })
  }

  const admin = createAdminClient()

  let userId: string | null
  try {
    userId = await findUserIdBySyncToken(admin, syncToken)
  } catch (error) {
    console.error('[products/sync] token lookup failed')
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to authenticate sync token.' },
      { status: 500 },
    )
  }

  if (!userId) {
    return NextResponse.json({ error: 'Invalid sync token.' }, { status: 401 })
  }

  try {
    const defaultCurrency = await getDefaultCurrencyForUser(admin, userId)
    const result = await syncProductsForUser(admin, userId, validation.rows, defaultCurrency)

    return NextResponse.json(result)
  } catch (error) {
    console.error('[products/sync] sync failed for user', userId)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Product sync failed.' },
      { status: 500 },
    )
  }
}
