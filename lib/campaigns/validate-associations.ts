import type { createClient } from '@/lib/supabase/server'
import type { CampaignPayload } from '@/lib/campaigns/validation'

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

export async function validateCampaignAssociations(supabase: SupabaseClient, userId: string, data: Pick<CampaignPayload, 'product_id' | 'offer_id'>) {
  if (data.product_id) {
    const { data: product, error } = await supabase.from('products').select('id').eq('id', data.product_id).eq('user_id', userId).maybeSingle()
    if (error || !product) return 'The selected product is unavailable in this account.'
  }
  if (data.offer_id) {
    const { data: offer, error } = await supabase.from('approved_offers').select('id').eq('id', data.offer_id).eq('user_id', userId).eq('is_approved', true).maybeSingle()
    if (error || !offer) return 'Choose an approved offer from this account.'
  }
  return null
}
