import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'

type ImportRow = {
  name?: unknown; price?: unknown; currency?: unknown; stock_count?: unknown
  category?: unknown; sku?: unknown; is_active?: unknown
}

export async function POST(request: Request) {
  const ipLimit = await enforceIpRateLimit(request, 'productsSync')
  if (ipLimit) return ipLimit
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  const userLimit = await enforceUserRateLimit(user.id, 'productsSync')
  if (userLimit) return userLimit

  let body: unknown
  try { body = await request.json() } catch { return apiError(ApiErrorCode.INVALID_JSON, 400) }
  const rows = body && typeof body === 'object' && !Array.isArray(body) ? (body as { products?: unknown }).products : null
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 500) {
    return NextResponse.json({ error: 'Import between 1 and 500 products at a time.' }, { status: 400 })
  }

  const { data: existing, error: lookupError } = await supabase.from('products')
    .select('id, name, sku').eq('user_id', user.id)
  if (lookupError) return apiError(ApiErrorCode.GENERIC, 500, undefined, lookupError.message)
  const bySku = new Map<string, { id: string }>(), byName = new Map<string, { id: string }>()
  for (const product of existing ?? []) {
    if (product.sku) bySku.set(product.sku.trim().toLocaleLowerCase(), product)
    byName.set(product.name.trim().toLocaleLowerCase(), product)
  }

  let created = 0, updated = 0
  const errors: Array<{ row: number; message: string }> = []
  for (const [index, raw] of rows.entries()) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { errors.push({ row: index + 2, message: 'Invalid product row.' }); continue }
    const row = raw as ImportRow
    const name = typeof row.name === 'string' ? row.name.trim() : ''
    if (name.length < 2 || name.length > 120) { errors.push({ row: index + 2, message: 'Name must be 2–120 characters.' }); continue }
    const price = row.price == null || row.price === '' ? null : Number(row.price)
    const stock = row.stock_count == null || row.stock_count === '' ? null : Number(row.stock_count)
    const currency = typeof row.currency === 'string' ? row.currency.trim().toUpperCase() || null : null
    if (price !== null && (!Number.isFinite(price) || price < 0)) { errors.push({ row: index + 2, message: 'Price must be zero or greater.' }); continue }
    if (price !== null && !currency) { errors.push({ row: index + 2, message: 'Currency is required when price is set.' }); continue }
    if (currency && !/^[A-Z]{3}$/.test(currency)) { errors.push({ row: index + 2, message: 'Currency must be a three-letter code.' }); continue }
    if (stock !== null && (!Number.isInteger(stock) || stock < 0)) { errors.push({ row: index + 2, message: 'Stock must be a whole number zero or greater.' }); continue }
    if (row.sku != null && typeof row.sku !== 'string' || row.category != null && typeof row.category !== 'string' || row.is_active != null && typeof row.is_active !== 'boolean') {
      errors.push({ row: index + 2, message: 'SKU, category, or active value has an invalid type.' }); continue
    }
    const sku = typeof row.sku === 'string' ? row.sku.trim() || null : null
    const category = typeof row.category === 'string' ? row.category.trim() || null : null
    const match = (sku && bySku.get(sku.toLocaleLowerCase())) ?? byName.get(name.toLocaleLowerCase())
    const importedAt = new Date().toISOString()
    const values = {
      name,
      ...(Object.hasOwn(row, 'price') ? { price } : {}),
      ...(Object.hasOwn(row, 'currency') ? { currency } : {}),
      ...(Object.hasOwn(row, 'stock_count') ? { stock_count: stock } : {}),
      ...(Object.hasOwn(row, 'category') ? { category } : {}),
      ...(Object.hasOwn(row, 'sku') ? { sku } : {}),
      ...(typeof row.is_active === 'boolean' ? { is_active: row.is_active } : {}),
      last_synced_at: importedAt,
      updated_at: importedAt,
    }
    const result = match
      ? await supabase.from('products').update(values).eq('id', match.id).eq('user_id', user.id).select('id').single()
      : await supabase.from('products').insert({ ...values, user_id: user.id, is_active: typeof row.is_active === 'boolean' ? row.is_active : true }).select('id').single()
    if (result.error) { errors.push({ row: index + 2, message: result.error.code === '23505' ? 'SKU or product name already exists.' : 'Could not save this product.' }); continue }
    if (match) updated++; else created++
    const saved = { id: result.data.id }
    byName.set(name.toLocaleLowerCase(), saved)
    if (sku) bySku.set(sku.toLocaleLowerCase(), saved)
  }
  return NextResponse.json({ created, updated, errors })
}
