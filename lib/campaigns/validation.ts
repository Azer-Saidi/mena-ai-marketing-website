export const CAMPAIGN_CHANNELS = ['instagram', 'facebook', 'whatsapp_status', 'whatsapp', 'email'] as const
export const CAMPAIGN_LANGUAGES = ['ar', 'en', 'fr'] as const
export const CAMPAIGN_TONES = ['friendly', 'professional', 'persuasive', 'luxury'] as const

export type CampaignPayload = {
  name: string
  goal: string
  audience: string
  product_id: string | null
  offer_id: string | null
  market: string
  channels: Array<(typeof CAMPAIGN_CHANNELS)[number]>
  language: (typeof CAMPAIGN_LANGUAGES)[number]
  tone: (typeof CAMPAIGN_TONES)[number]
  start_date: string | null
  end_date: string | null
  budget: number | null
  budget_currency: string | null
  success_measure: string | null
}

const validDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value)

export function parseCampaignPayload(input: unknown): { data?: CampaignPayload; error?: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Invalid campaign data.' }
  const value = input as Record<string, unknown>
  const name = typeof value.name === 'string' ? value.name.trim() : ''
  const goal = typeof value.goal === 'string' ? value.goal.trim() : ''
  const audience = typeof value.audience === 'string' ? value.audience.trim() : ''
  const market = typeof value.market === 'string' ? value.market.trim() : ''
  const successMeasure = typeof value.success_measure === 'string' ? value.success_measure.trim() : ''
  if (name.length < 2 || name.length > 120) return { error: 'Campaign name must be between 2 and 120 characters.' }
  if (goal.length < 3 || goal.length > 1000) return { error: 'Campaign goal must be between 3 and 1000 characters.' }
  if (audience.length < 2 || audience.length > 500) return { error: 'Target audience must be between 2 and 500 characters.' }
  if (market.length < 2 || market.length > 120) return { error: 'Market is required and must be 120 characters or fewer.' }
  if (successMeasure.length > 240) return { error: 'Success measure must be 240 characters or fewer.' }
  if (!Array.isArray(value.channels) || value.channels.length < 1 || value.channels.some((channel) => !CAMPAIGN_CHANNELS.includes(channel as (typeof CAMPAIGN_CHANNELS)[number]))) return { error: 'Choose at least one supported channel.' }
  if (!CAMPAIGN_LANGUAGES.includes(value.language as (typeof CAMPAIGN_LANGUAGES)[number])) return { error: 'Choose a supported language.' }
  if (!CAMPAIGN_TONES.includes(value.tone as (typeof CAMPAIGN_TONES)[number])) return { error: 'Choose a supported brand tone.' }
  if (value.start_date != null && value.start_date !== '' && !validDate(value.start_date)) return { error: 'Start date is invalid.' }
  if (value.end_date != null && value.end_date !== '' && !validDate(value.end_date)) return { error: 'End date is invalid.' }
  const startDate = typeof value.start_date === 'string' && value.start_date ? value.start_date : null
  const endDate = typeof value.end_date === 'string' && value.end_date ? value.end_date : null
  if (startDate && endDate && endDate < startDate) return { error: 'End date cannot be before the start date.' }
  const budget = value.budget == null || value.budget === '' ? null : Number(value.budget)
  if (budget != null && (!Number.isFinite(budget) || budget < 0)) return { error: 'Budget must be zero or greater.' }
  const rawCurrency = typeof value.budget_currency === 'string' ? value.budget_currency.trim().toUpperCase() : ''
  if (budget != null && !/^[A-Z]{3}$/.test(rawCurrency)) return { error: 'Enter a three-letter currency code for the budget.' }
  if (rawCurrency && !/^[A-Z]{3}$/.test(rawCurrency)) return { error: 'Currency must be a three-letter code.' }
  for (const key of ['product_id', 'offer_id']) {
    if (value[key] != null && value[key] !== '' && (typeof value[key] !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value[key]))) return { error: `Invalid ${key === 'product_id' ? 'product' : 'offer'} selection.` }
  }
  return {
    data: {
      name, goal, audience, market, success_measure: successMeasure || null,
      channels: [...new Set(value.channels as CampaignPayload['channels'])],
      language: value.language as CampaignPayload['language'], tone: value.tone as CampaignPayload['tone'],
      product_id: typeof value.product_id === 'string' && value.product_id ? value.product_id : null,
      offer_id: typeof value.offer_id === 'string' && value.offer_id ? value.offer_id : null,
      start_date: startDate, end_date: endDate, budget,
      budget_currency: rawCurrency || null,
    },
  }
}
