import { createHash } from 'crypto'
import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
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
    return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  }

  const ipRateLimit = await enforceIpRateLimit(request, 'productsSync')
  if (ipRateLimit) return ipRateLimit

  let body: ProductSyncRequest
  try {
    const parsedBody: unknown = await request.json()
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    body = parsedBody as ProductSyncRequest
  } catch {
    return apiError(ApiErrorCode.INVALID_JSON, 400)
  }

  const syncToken = typeof body.sync_token === 'string' ? body.sync_token.trim() : ''
  if (!syncToken) {
    return apiError(ApiErrorCode.SYNC_TOKEN_REQUIRED, 401)
  }

  const tokenRateLimit = await enforceSyncTokenRateLimit(hashSyncToken(syncToken))
  if (tokenRateLimit) return tokenRateLimit

  const validation = validateSyncPayload(body.products)
  if (!validation.valid) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, validation.error)
  }

  const admin = createAdminClient()

  let userId: string | null
  try {
    userId = await findUserIdBySyncToken(admin, syncToken)
  } catch (error) {
    console.error('[products/sync] token lookup failed')
    return apiError(
      ApiErrorCode.AUTH_SYNC_TOKEN_FAILED,
      500,
      undefined,
      error instanceof Error ? error.message : undefined,
    )
  }

  if (!userId) {
    return apiError(ApiErrorCode.INVALID_SYNC_TOKEN, 401)
  }

  try {
    const defaultCurrency = await getDefaultCurrencyForUser(admin, userId)
    const result = await syncProductsForUser(admin, userId, validation.rows, defaultCurrency)

    return NextResponse.json(result)
  } catch (error) {
    console.error('[products/sync] sync failed for user', userId)
    return apiError(
      ApiErrorCode.PRODUCT_SYNC_FAILED,
      500,
      undefined,
      error instanceof Error ? error.message : undefined,
    )
  }
}
