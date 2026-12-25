export type SourceReference = {
  type?: string
  source_table?: string | null
  source_id?: string | null
  id?: string | null
  source_revision_at?: string | null
  freshness_status?: string
  inventory_freshness_status?: 'current' | 'stale'
  inventory_last_synced_at?: string | null
  [key: string]: unknown
}

export const PRODUCT_STOCK_FRESHNESS_MS = 24 * 60 * 60 * 1000

const REVISION_TABLES = new Set(['products', 'approved_offers', 'business_profiles', 'campaigns'])

type CurrentSourceRow = {
  id: string
  updated_at?: string | null
  is_active?: boolean
  last_synced_at?: string | null
  is_approved?: boolean
  start_date?: string
  end_date?: string
}

function tableForSource(source: SourceReference): string | null {
  if (source.source_table) return source.source_table
  if (source.type === 'product') return 'products'
  if (source.type === 'offer') return 'approved_offers'
  if (source.type === 'business_context' && source.name === 'Business profile') return 'business_profiles'
  return null
}

/**
 * Compare captured source revisions to current owner-scoped records. This uses
 * revision equality rather than an arbitrary age cutoff. Missing/deleted or
 * legacy references without a captured revision are stale by default.
 */
export async function checkSourceFreshness(
  supabase: Awaited<ReturnType<typeof import('@/lib/supabase/server').createClient>>,
  userId: string,
  sources: SourceReference[],
  now = new Date(),
): Promise<{ sources: SourceReference[]; stale: SourceReference[]; error: boolean }> {
  const idsByTable = new Map<string, Set<string>>()
  for (const source of sources) {
    const table = tableForSource(source)
    const id = source.source_id || source.id
    if (!table || !REVISION_TABLES.has(table) || !id) continue
    if (!idsByTable.has(table)) idsByTable.set(table, new Set())
    idsByTable.get(table)!.add(id)
  }

  const currentRevisions = new Map<string, string>()
  const currentValidity = new Map<string, boolean>()
  const currentInventorySyncs = new Map<string, string | null>()
  let error = false
  await Promise.all([...idsByTable.entries()].map(async ([table, ids]) => {
    let rows: CurrentSourceRow[] = []
    let queryFailed = false
    if (table === 'products') {
      const result = await supabase.from('products').select('id, updated_at, is_active, last_synced_at').eq('user_id', userId).in('id', [...ids])
      queryFailed = Boolean(result.error)
      rows = (result.data ?? []) as unknown as CurrentSourceRow[]
    } else if (table === 'approved_offers') {
      const result = await supabase.from('approved_offers').select('id, updated_at, is_approved, start_date, end_date').eq('user_id', userId).in('id', [...ids])
      queryFailed = Boolean(result.error)
      rows = (result.data ?? []) as unknown as CurrentSourceRow[]
    } else if (table === 'business_profiles') {
      const result = await supabase.from('business_profiles').select('id, updated_at').eq('user_id', userId).in('id', [...ids])
      queryFailed = Boolean(result.error)
      rows = (result.data ?? []) as unknown as CurrentSourceRow[]
    } else if (table === 'campaigns') {
      const result = await supabase.from('campaigns').select('id, updated_at').eq('user_id', userId).in('id', [...ids])
      queryFailed = Boolean(result.error)
      rows = (result.data ?? []) as unknown as CurrentSourceRow[]
    }
    if (queryFailed) {
      error = true
      return
    }
    for (const row of rows) {
      const key = `${table}:${row.id}`
      if (typeof row.updated_at === 'string') currentRevisions.set(key, row.updated_at)
      if (table === 'products') currentInventorySyncs.set(key, typeof row.last_synced_at === 'string' ? row.last_synced_at : null)
      const validProduct = table !== 'products' || row.is_active === true
      const validOffer = table !== 'approved_offers' || (
        row.is_approved === true &&
        typeof row.start_date === 'string' && new Date(row.start_date).getTime() <= Date.now() &&
        typeof row.end_date === 'string' && new Date(row.end_date).getTime() >= Date.now()
      )
      currentValidity.set(key, validProduct && validOffer)
    }
  }))

  const nextSources = sources.map((source) => {
    if (source.freshness_status === 'owner_input' && !source.source_table && !source.source_id) return source
    const table = tableForSource(source)
    const id = source.source_id || source.id
    const currentRevision = table && id ? currentRevisions.get(`${table}:${id}`) : undefined
    const capturedRevision = source.source_revision_at
    const key = table && id ? `${table}:${id}` : ''
    const current = Boolean(capturedRevision && currentRevision && capturedRevision === currentRevision && currentValidity.get(key) !== false)
    const inventoryLastSyncedAt = table === 'products' ? currentInventorySyncs.get(key) ?? null : null
    const inventorySyncTime = inventoryLastSyncedAt ? new Date(inventoryLastSyncedAt).getTime() : Number.NaN
    const inventoryCurrent = Number.isFinite(inventorySyncTime) && inventorySyncTime <= now.getTime() && now.getTime() - inventorySyncTime <= PRODUCT_STOCK_FRESHNESS_MS
    return {
      ...source,
      source_table: table,
      source_id: id ?? null,
      current_revision_at: currentRevision ?? null,
      freshness_status: current ? 'current_at_approval' : 'stale',
      ...(table === 'products' ? {
        inventory_last_synced_at: inventoryLastSyncedAt,
        inventory_freshness_status: inventoryCurrent ? 'current' as const : 'stale' as const,
      } : {}),
    }
  })
  return {
    sources: nextSources,
    stale: nextSources.filter((source) => source.freshness_status === 'stale'),
    error,
  }
}
