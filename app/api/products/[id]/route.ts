import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'

type ProductUpdate = {
  name?: unknown
  price?: unknown
  currency?: unknown
  stock_count?: unknown
  category?: unknown
  sku?: unknown
  is_active?: unknown
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ipRateLimit = await enforceIpRateLimit(request, 'productsSync')
  if (ipRateLimit) return ipRateLimit
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)

  const userRateLimit = await enforceUserRateLimit(user.id, 'productsSync')
  if (userRateLimit) return userRateLimit

  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product ID is invalid.')
  }

  let body: ProductUpdate
  try {
    body = await request.json()
  } catch {
    return apiError(ApiErrorCode.INVALID_JSON, 400)
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product update must be an object.')
  }

  const { data: existing, error: lookupError } = await supabase
    .from('products')
    .select('price, currency')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (lookupError) return apiError(ApiErrorCode.GENERIC, 500)
  if (!existing) return apiError(ApiErrorCode.GENERIC, 404, undefined, 'Product not found.')

  const updatedAt = new Date().toISOString()
  const update: Record<string, string | number | boolean | null> = { updated_at: updatedAt }
  if ('name' in body) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 120) {
      return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product name must be between 2 and 120 characters.')
    }
    update.name = body.name.trim()
  }

  const priceWasProvided = 'price' in body
  const nextPrice = priceWasProvided
    ? body.price == null || body.price === '' ? null : Number(body.price)
    : existing.price
  if (priceWasProvided) {
    if (nextPrice !== null && (!Number.isFinite(nextPrice) || nextPrice < 0)) {
      return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Price must be zero or greater.')
    }
    update.price = nextPrice
  }

  const currencyWasProvided = 'currency' in body
  const nextCurrency = currencyWasProvided
    ? typeof body.currency === 'string' ? body.currency.trim().toUpperCase() || null : null
    : existing.currency
  if (currencyWasProvided && nextCurrency && !/^[A-Z]{3}$/.test(nextCurrency)) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Currency must be a three-letter code.')
  }
  if (currencyWasProvided) update.currency = nextCurrency
  if (nextPrice !== null && !nextCurrency) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Currency is required when a price is entered.')
  }

  if ('stock_count' in body) {
    const stock = body.stock_count == null || body.stock_count === '' ? null : Number(body.stock_count)
    if (stock !== null && (!Number.isInteger(stock) || stock < 0)) {
      return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Stock quantity must be a whole number zero or greater.')
    }
    update.stock_count = stock
    update.last_synced_at = updatedAt
  }

  for (const field of ['category', 'sku'] as const) {
    if (!(field in body)) continue
    const value = body[field]
    if (value != null && typeof value !== 'string') {
      return apiError(ApiErrorCode.GENERIC, 400, undefined, `${field} must be text.`)
    }
    update[field] = typeof value === 'string' ? value.trim() || null : null
  }

  if ('is_active' in body) {
    if (typeof body.is_active !== 'boolean') {
      return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product status must be true or false.')
    }
    update.is_active = body.is_active
  }

  if (Object.keys(update).length === 0) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'No product fields were provided.')
  }

  const { data, error } = await supabase
    .from('products')
    .update(update)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id, user_id, name, price, currency, stock_count, category, sku, is_active, last_synced_at, created_at, updated_at')
    .single()

  if (error) {
    if (error.code === '23505') return apiError(ApiErrorCode.GENERIC, 409, undefined, 'A product with this name or SKU already exists.')
    return apiError(ApiErrorCode.GENERIC, 500)
  }

  return NextResponse.json({ product: data })
}
