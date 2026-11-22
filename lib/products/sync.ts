import type { SupabaseClient } from '@supabase/supabase-js'
import type { ProductSyncInput, ProductSyncResult } from '@/lib/products/types'

type NormalizedProduct = {
  name: string
  price: number | null
  currency: string | null
  stock_count: number | null
  category: string | null
  sku: string | null
}

function parseOptionalNumber(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function parseOptionalInteger(value: number | string | null | undefined): number | null {
  const parsed = parseOptionalNumber(value)
  if (parsed == null) return null
  return Math.trunc(parsed)
}

export function normalizeSyncProduct(row: ProductSyncInput): NormalizedProduct | null {
  const name = typeof row.name === 'string' ? row.name.trim() : ''
  if (!name) return null

  const sku = typeof row.sku === 'string' ? row.sku.trim() || null : null

  return {
    name,
    price: parseOptionalNumber(row.price),
    currency: typeof row.currency === 'string' ? row.currency.trim().toUpperCase() || null : null,
    stock_count: parseOptionalInteger(row.stock_count),
    category: row.category?.trim() || null,
    sku,
  }
}

export function validateSyncPayload(products: unknown): {
  valid: boolean
  error?: string
  rows: NormalizedProduct[]
} {
  if (!Array.isArray(products)) {
    return { valid: false, error: 'products must be an array.', rows: [] }
  }

  const rows: NormalizedProduct[] = []
  for (let index = 0; index < products.length; index += 1) {
    const item = products[index]
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: `products[${index}] must be an object.`, rows: [] }
    }

    const row = item as Record<string, unknown>
    if (typeof row.name !== 'string' || row.name.trim().length < 2 || row.name.trim().length > 120) {
      return { valid: false, error: `products[${index}].name must be between 2 and 120 characters.`, rows: [] }
    }

    for (const field of ['price', 'stock_count'] as const) {
      const value = row[field]
      if (value === undefined || value === null || value === '') continue
      if (typeof value !== 'string' && typeof value !== 'number') {
        return { valid: false, error: `products[${index}].${field} must be numeric.`, rows: [] }
      }
      const numericValue = Number(value)
      if (!Number.isFinite(numericValue) || numericValue < 0 || (field === 'stock_count' && !Number.isInteger(numericValue))) {
        return { valid: false, error: `products[${index}].${field} must be a non-negative ${field === 'stock_count' ? 'whole number' : 'number'}.`, rows: [] }
      }
    }

    for (const field of ['currency', 'category', 'sku'] as const) {
      if (row[field] !== undefined && row[field] !== null && typeof row[field] !== 'string') {
        return { valid: false, error: `products[${index}].${field} must be text.`, rows: [] }
      }
    }
    if (typeof row.currency === 'string' && row.currency.trim() && !/^[A-Za-z]{3}$/.test(row.currency.trim())) {
      return { valid: false, error: `products[${index}].currency must be a three-letter code.`, rows: [] }
    }

    const normalized = normalizeSyncProduct(item as ProductSyncInput)
    if (!normalized) {
      return {
        valid: false,
        error: `products[${index}] is missing a required name field.`,
        rows: [],
      }
    }

    rows.push(normalized)
  }

  return { valid: true, rows }
}

export async function syncProductsForUser(
  admin: SupabaseClient,
  userId: string,
  rows: NormalizedProduct[],
  defaultCurrency: string | null,
): Promise<ProductSyncResult> {
  const now = new Date().toISOString()
  let created = 0
  let updated = 0
  const syncedIds: string[] = []

  for (const row of rows) {
    const payload = {
      user_id: userId,
      name: row.name,
      price: row.price,
      currency: row.currency ?? defaultCurrency,
      stock_count: row.stock_count,
      category: row.category,
      sku: row.sku,
      is_active: true,
      last_synced_at: now,
      updated_at: now,
    }

    let existingQuery = admin.from('products').select('id').eq('user_id', userId)

    if (row.sku) {
      existingQuery = existingQuery.eq('sku', row.sku)
    } else {
      existingQuery = existingQuery.eq('name', row.name).or('sku.is.null,sku.eq.')
    }

    const { data: existing, error: lookupError } = await existingQuery.maybeSingle()
    if (lookupError) {
      throw new Error(lookupError.message)
    }

    if (existing?.id) {
      const { error: updateError } = await admin
        .from('products')
        .update(payload)
        .eq('id', existing.id)
        .eq('user_id', userId)

      if (updateError) throw new Error(updateError.message)
      syncedIds.push(existing.id)
      updated += 1
    } else {
      const { data: inserted, error: insertError } = await admin
        .from('products')
        .insert({ ...payload, created_at: now })
        .select('id')
        .single()

      if (insertError) throw new Error(insertError.message)
      if (inserted?.id) syncedIds.push(inserted.id)
      created += 1
    }
  }

  let deactivated = 0
  if (rows.length > 0) {
    const { data: activeProducts, error: activeError } = await admin
      .from('products')
      .select('id')
      .eq('user_id', userId)
      .eq('is_active', true)

    if (activeError) throw new Error(activeError.message)

    const staleIds =
      activeProducts
        ?.map((product) => product.id)
        .filter((id) => !syncedIds.includes(id)) ?? []

    if (staleIds.length > 0) {
      const { error: deactivateError } = await admin
        .from('products')
        .update({ is_active: false, updated_at: now })
        .eq('user_id', userId)
        .in('id', staleIds)

      if (deactivateError) throw new Error(deactivateError.message)
      deactivated = staleIds.length
    }
  }

  const { error: profileSyncError } = await admin
    .from('business_profiles')
    .upsert(
      {
        user_id: userId,
        last_synced_at: now,
        updated_at: now,
      },
      { onConflict: 'user_id' },
    )

  if (profileSyncError) throw new Error(profileSyncError.message)

  return { created, updated, deactivated }
}

export async function findUserIdBySyncToken(
  admin: SupabaseClient,
  syncToken: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from('profiles')
    .select('id')
    .eq('products_sync_token', syncToken)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data?.id ?? null
}

export async function getDefaultCurrencyForUser(
  admin: SupabaseClient,
  userId: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from('business_profiles')
    .select('currency')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data?.currency?.trim() || null
}
