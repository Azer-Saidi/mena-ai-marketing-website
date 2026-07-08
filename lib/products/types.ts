export type ProductSyncInput = {
  name: string
  price?: number | string | null
  currency?: string | null
  stock_count?: number | string | null
  category?: string | null
  sku?: string | null
}

export type ProductSyncResult = {
  created: number
  updated: number
  deactivated: number
}

export type ProductRow = {
  id: string
  user_id: string
  name: string
  price: number | null
  currency: string | null
  stock_count: number | null
  category: string | null
  sku: string | null
  is_active: boolean
  last_synced_at: string | null
  created_at: string
  updated_at: string
}
