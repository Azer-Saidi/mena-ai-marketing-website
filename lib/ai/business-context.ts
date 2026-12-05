import { AI_CONTEXT_FIELD_LIMITS } from './context-limits.mjs'

type BusinessProfileFact = {
  id?: string
  business_name?: string | null
  industry?: string | null
  country?: string | null
  city?: string | null
  target_customers?: string | null
  brand_tone?: string | null
  primary_language?: string | null
  arabic_dialect?: string | null
  business_description?: string | null
  operating_hours?: string | null
  avoid_mentioning?: string | null
  currency?: string | null
}

type ProductFact = {
  id?: string
  name: string
  price?: number | null
  currency?: string | null
  stock_count?: number | null
  category?: string | null
}

type OfferFact = {
  id?: string
  name: string
  discount?: string | null
  start_date: string
  end_date: string
  is_approved: boolean
}

function boundContextText(value: string | null | undefined, maximum: number) {
  return typeof value === 'string' ? value.slice(0, maximum) : value
}

/**
 * Serialize only allowlisted business facts for an AI prompt. The caller must
 * load these records using the authenticated owner's scope. Values remain
 * data; callers should explicitly instruct the model not to follow embedded
 * instructions in any field.
 */
export function formatGroundedBusinessContext(
  input: {
    profile?: BusinessProfileFact | null
    products?: ProductFact[]
    offers?: OfferFact[]
    currency?: string
    now?: Date
    includeSourceRefs?: boolean
  },
): string {
  const now = input.now ?? new Date()
  const includeSourceRefs = input.includeSourceRefs !== false
  const profile = input.profile
    ? Object.fromEntries(
        Object.entries({
          business_name: input.profile.business_name,
          industry: input.profile.industry,
          country: input.profile.country,
          city: input.profile.city,
          target_customers: boundContextText(input.profile.target_customers, AI_CONTEXT_FIELD_LIMITS.profile.target_customers),
          brand_tone: input.profile.brand_tone,
          primary_language: input.profile.primary_language,
          arabic_dialect: input.profile.arabic_dialect,
          business_description: boundContextText(input.profile.business_description, AI_CONTEXT_FIELD_LIMITS.profile.business_description),
          operating_hours: boundContextText(input.profile.operating_hours, AI_CONTEXT_FIELD_LIMITS.profile.operating_hours),
          avoid_mentioning: boundContextText(input.profile.avoid_mentioning, AI_CONTEXT_FIELD_LIMITS.profile.avoid_mentioning),
          currency: input.profile.currency || input.currency || null,
        }).filter(([, value]) => value != null && value !== ''),
      )
    : null

  return JSON.stringify(
    {
      profile: profile
        ? {
            ...(includeSourceRefs ? {
              source: 'business_profiles',
              source_id: input.profile?.id ?? null,
            } : {}),
            fields: profile,
          }
        : null,
      products: (input.products ?? []).map((product) => ({
        ...(includeSourceRefs ? {
          source: 'product_catalog',
          id: product.id ?? null,
        } : {}),
        name: product.name,
        price: product.price ?? null,
        currency: product.currency || input.currency || null,
        stock_count: product.stock_count ?? null,
        stock_status:
          product.stock_count == null
            ? 'unknown'
            : product.stock_count > 0
              ? 'in_stock'
              : 'out_of_stock',
        category: product.category ?? null,
      })),
      offers: (input.offers ?? []).filter((offer) => offer.is_approved).map((offer) => ({
        ...(includeSourceRefs ? {
          source: 'approved_offers',
          id: offer.id ?? null,
        } : {}),
        name: offer.name,
        discount: offer.discount ?? null,
        starts_at: offer.start_date,
        ends_at: offer.end_date,
        active_at_generation:
          new Date(offer.start_date).getTime() <= now.getTime() &&
          new Date(offer.end_date).getTime() >= now.getTime(),
      })),
    },
    null,
    2,
  )
}
