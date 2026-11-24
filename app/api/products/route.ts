import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import type { ProductRow } from '@/lib/products/types'

const DEMO_PRODUCTS: Array<Partial<ProductRow>> = [
  {
    id: 'demo-prod-1',
    name: 'Pistachio Cheesecake',
    price: 320,
    currency: 'EGP',
    stock_count: 14,
    category: 'Bakery',
    sku: 'CAKE-PIST-01',
    is_active: true,
  },
  {
    id: 'demo-prod-2',
    name: 'Chocolate Fudge Cake',
    price: 250,
    currency: 'EGP',
    stock_count: 8,
    category: 'Bakery',
    sku: 'CAKE-CHOC-02',
    is_active: true,
  },
  {
    id: 'demo-prod-3',
    name: 'Red Velvet Cupcakes (Box of 6)',
    price: 180,
    currency: 'EGP',
    stock_count: 0,
    category: 'Cupcakes',
    sku: 'CUP-REDV-06',
    is_active: true,
  },
]

export async function GET(request: Request) {
  const ipRateLimit = await enforceIpRateLimit(request, 'productsRead')
  if (ipRateLimit) return ipRateLimit

  if (!isSupabaseConfigured) {
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    return NextResponse.json({
      products: DEMO_PRODUCTS,
      isDemo: true,
    })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  const userRateLimit = await enforceUserRateLimit(user.id, 'productsRead')
  if (userRateLimit) return userRateLimit

  const status = new URL(request.url).searchParams.get('status') ?? 'active'
  let query = supabase
    .from('products')
    .select('id, user_id, name, price, currency, stock_count, category, sku, is_active, last_synced_at, created_at, updated_at')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  if (status === 'active') query = query.eq('is_active', true)
  else if (status === 'inactive') query = query.eq('is_active', false)
  else if (status !== 'all') return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Invalid product status filter.')

  const { data, error } = await query

  if (error) {
    console.error('[products/route] fetch failed', error)
    if (isDevMockDataAllowed()) {
      return NextResponse.json({ products: DEMO_PRODUCTS, isDemo: true })
    }
    return apiError(ApiErrorCode.GENERIC, 500, undefined, error.message)
  }

  return NextResponse.json({ products: data ?? [] })
}

export async function POST(request: Request) {
  const ipRateLimit = await enforceIpRateLimit(request, 'productsSync')
  if (ipRateLimit) return ipRateLimit

  if (!isSupabaseConfigured) {
    return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  const userRateLimit = await enforceUserRateLimit(user.id, 'productsSync')
  if (userRateLimit) return userRateLimit

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return apiError(ApiErrorCode.INVALID_JSON, 400)
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return apiError(ApiErrorCode.INVALID_JSON, 400)
  }
  const fields = body as Record<string, unknown>
  if (
    (fields.price !== undefined && fields.price !== null && fields.price !== '' && typeof fields.price !== 'string' && typeof fields.price !== 'number') ||
    (fields.stock_count !== undefined && fields.stock_count !== null && fields.stock_count !== '' && typeof fields.stock_count !== 'string' && typeof fields.stock_count !== 'number') ||
    (fields.currency !== undefined && fields.currency !== null && typeof fields.currency !== 'string') ||
    (fields.category !== undefined && fields.category !== null && typeof fields.category !== 'string') ||
    (fields.sku !== undefined && fields.sku !== null && typeof fields.sku !== 'string')
  ) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product fields have invalid types.')
  }

  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  if (!name || name.length < 2 || name.length > 120) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product name must be between 2 and 120 characters.')
  }

  const parsedPrice = fields.price != null && fields.price !== '' ? Number(fields.price) : null
  const parsedStock = fields.stock_count != null && fields.stock_count !== '' ? Number(fields.stock_count) : null
  const currency = typeof fields.currency === 'string' ? fields.currency.trim().toUpperCase() || null : null
  if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Price must be zero or greater.')
  }
  if (parsedPrice !== null && !currency) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Currency is required when a price is entered.')
  }
  if (currency && !/^[A-Z]{3}$/.test(currency)) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Currency must be a three-letter code.')
  }
  if (parsedStock !== null && (!Number.isInteger(parsedStock) || parsedStock < 0)) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Stock quantity must be a whole number zero or greater.')
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      user_id: user.id,
      name,
      price: parsedPrice,
      currency,
      stock_count: parsedStock,
      category: typeof fields.category === 'string' ? fields.category.trim() || null : null,
      sku: typeof fields.sku === 'string' ? fields.sku.trim() || null : null,
      is_active: true,
      last_synced_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    console.error('[products/route] insert failed', error)
    if (error.code === '23505') {
      return apiError(ApiErrorCode.GENERIC, 409, undefined, 'A product with this identifier already exists.')
    }
    return apiError(ApiErrorCode.GENERIC, 500, undefined, error.message)
  }

  return NextResponse.json({ product: data }, { status: 201 })
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured) {
    return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')?.trim()

  if (!id) {
    return apiError(ApiErrorCode.GENERIC, 400, undefined, 'Product ID is required.')
  }

  const { error } = await supabase
    .from('products')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    return apiError(ApiErrorCode.GENERIC, 500, undefined, error.message)
  }

  return NextResponse.json({ success: true })
}
