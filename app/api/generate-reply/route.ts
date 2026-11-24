import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { isDemoFallbackAllowed } from '@/lib/ai-config'
import { handleAiRouteError, rejectDemoMode } from '@/lib/ai-route-helpers'
import { AiProviderError } from '@/lib/ai-provider-error'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import { enforceReplySafety, filterActiveOffers, findExpiredOfferMention, findUncitedClaims, isPersuasiveClaimAllowed } from '@/lib/reply-bot/rules.mjs'
import { suggestCurrencyForCountry } from '@/lib/business-profile/constants'

type GenerateReplyRequest = {
  customerMessage?: string
  tone?: string
  language?: string
  businessContext?: string
  count?: number
  productId?: string
  persuasive?: boolean
  darijaScript?: 'latin' | 'arabic'
  customerLanguage?: string
  customerName?: string
  privacyMode?: boolean
  channel?: string
  offerId?: string
}

const FREE_REPLY_LIMIT = 20

export async function POST(request: Request) {
  let body: GenerateReplyRequest
  try {
    const parsedBody: unknown = await request.json()
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    body = parsedBody as GenerateReplyRequest
  } catch {
    return apiError(ApiErrorCode.INVALID_JSON, 400)
  }

  const customerMessage = body.customerMessage?.trim()
  const tone = body.tone?.trim() || 'Friendly'
  const language = normalizeReplyLanguage(body.language)
  const businessContext = body.businessContext?.trim() || ''
  const productId = body.productId?.trim()
  const persuasive = body.persuasive === true
  const darijaScript = body.darijaScript === 'latin' ? 'latin' : 'arabic'
  const customerLanguage = body.customerLanguage?.trim() || language
  const privacyMode = body.privacyMode === true
  const customerName = body.customerName?.trim() || 'Customer'
  const channel = ['whatsapp', 'instagram', 'facebook', 'email'].includes(body.channel || '') ? body.channel! : 'manual'
  const offerId = body.offerId?.trim() || 'relevant'
  const count = Math.min(Math.max(body.count ?? 3, 1), 4)

  if (!customerMessage) {
    return apiError(ApiErrorCode.CUSTOMER_MESSAGE_REQUIRED, 400)
  }

  const ipRateLimit = await enforceIpRateLimit(request, 'generateReply')
  if (ipRateLimit) return ipRateLimit

  if (!isSupabaseConfigured) {
    return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503, undefined, 'Connect the business database before generating grounded replies.')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  const userRateLimit = await enforceUserRateLimit(user.id, 'generateReply')
  if (userRateLimit) return userRateLimit

  // Check usage limits
  const monthStart = new Date()
  monthStart.setUTCDate(1)
  monthStart.setUTCHours(0, 0, 0, 0)
  const [{ data: planProfile, error: planError }, { count: usageCount, error: usageError }] = await Promise.all([
    supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle(),
    supabase.from('usage_logs').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('feature', 'generate_reply').gte('created_at', monthStart.toISOString()),
  ])
  if (planError || usageError) {
    console.error('[Reply generation] usage limit lookup failed:', planError?.code ?? usageError?.code)
    return NextResponse.json({ error: 'Could not verify your AI usage limit. Check the Supabase profiles and usage_logs setup, then retry.' }, { status: 503 })
  }
  const plan = planProfile?.plan === 'pro' || planProfile?.plan === 'agency' ? planProfile.plan : 'free'
  const used = usageCount ?? 0

  if (plan === 'free' && used >= FREE_REPLY_LIMIT) {
    return apiError(
      ApiErrorCode.FREE_PLAN_REPLY_LIMIT,
      429,
      { limit: FREE_REPLY_LIMIT },
      `Free plan limit reached: ${FREE_REPLY_LIMIT} AI replies this month.`,
    )
  }

  const { data: businessProfile, error: businessProfileError } = await getBusinessProfile(supabase, user.id)
  if (businessProfileError) {
    console.error('[Reply generation] business profile lookup failed:', businessProfileError.code)
    return NextResponse.json({ error: 'Could not check your business profile and message retention settings. Please retry.' }, { status: 503 })
  }
  const messageRetentionDays = Math.min(365, Math.max(1, Number(businessProfile?.customer_message_retention_days ?? 30)))
  const messageCutoff = new Date(Date.now() - messageRetentionDays * 24 * 60 * 60 * 1000).toISOString()
  const { error: retentionError } = await supabase.from('conversations').delete().eq('user_id', user.id).lt('created_at', messageCutoff)
  if (retentionError) {
    console.error('[Reply generation] expired customer messages could not be removed:', retentionError.code)
    return NextResponse.json({ error: 'Could not enforce customer message retention. Please retry.' }, { status: 503 })
  }
  const [productResult, offerResult] = await Promise.all([
    getUserProductsForReply(supabase, user.id, productId),
    getUserApprovedOffers(supabase, user.id),
  ])
  if (productResult.error || offerResult.error) {
    console.error('[Reply generation] grounding context lookup failed:', {
      products: productResult.error?.code,
      offers: offerResult.error?.code,
    })
    return NextResponse.json(
      { error: 'Could not load the product catalog and approved offers. Check the database setup, then retry.' },
      { status: 503 },
    )
  }
  const products = productResult.data
  const allOffers = offerResult.data as Array<{ id: string; name: string; discount: string | null; start_date: string; end_date: string; is_approved: boolean }>
  const now = new Date()
  const selectedOffer = offerId === 'none' ? null : allOffers.find((offer) => offer.id === offerId)
  const consideredOffers = offerId === 'relevant' ? allOffers : selectedOffer ? [selectedOffer] : []
  const activeOffers = filterActiveOffers(consideredOffers, now) as typeof allOffers
  const selectedExpiredOffer = selectedOffer && new Date(selectedOffer.end_date).getTime() < now.getTime() ? selectedOffer : null
  const expiredOffer = selectedExpiredOffer || findExpiredOfferMention(customerMessage, allOffers, now)
  const workspaceCurrency = businessProfile?.currency || suggestCurrencyForCountry(businessProfile?.country || '') || ''

  const prompt = buildReplyPrompt({
    customerMessage,
    tone,
    language,
    businessContext,
    count,
    businessProfile,
    products,
    offers: activeOffers,
    currency: workspaceCurrency,
    persuasive,
    darijaScript,
  })

  const provider = process.env.AI_PROVIDER || 'openrouter'

  let generatedText: string
  let model: string
  let mode: 'ai' | 'demo'

  try {
    const result =
      provider === 'deepseek'
        ? await generateWithDeepSeek(prompt)
        : provider === 'groq'
          ? await generateWithGroq(prompt)
          : provider === 'gemini'
            ? await generateWithGeminiReply(prompt)
            : provider === 'openrouter'
              ? await generateWithOpenRouter(prompt)
              : provider === 'openai'
                ? await generateWithOpenAI(prompt)
                : await generateWithOllama(prompt)

    generatedText = result.generatedText
    model = result.model
    mode = result.mode === 'demo' ? 'demo' : 'ai'
    rejectDemoMode(mode)
  } catch (error) {
    return handleAiRouteError(error)
  }

  if (mode === 'ai' && !isValidAIResponse(generatedText)) {
    return apiError(ApiErrorCode.AI_MALFORMED_RESPONSE, 502)
  }

  let replies: string[]
  try {
    replies = parseReplies(generatedText, count)
  } catch (error) {
    return handleAiRouteError(error)
  }

  const customerMessageLower = customerMessage.toLocaleLowerCase()
  const selectedProductHasUnknownStock = products.some(
    (product) => product.stock_count == null && (product.id === productId || customerMessageLower.includes(product.name.toLocaleLowerCase())),
  )
  if (selectedProductHasUnknownStock) replies = replies.map((reply) => removeUnknownStockFollowUpPromises(reply, language))
  replies = replies.map((reply) => enforceReplySafety(reply, { tone, language, activeOffers, allOffers, now }))

  const replySources = [
    ...products.map((product) => ({ type: 'product', id: product.id, name: product.name, price: product.price, currency: product.currency || workspaceCurrency, stock_count: product.stock_count })),
    ...(businessProfile ? [{ type: 'business_context', name: 'Business profile' }] : []),
    ...(businessContext ? [{ type: 'business_context', name: 'Owner-provided context', content: businessContext }] : []),
    ...activeOffers.map((offer) => ({ type: 'offer', id: offer.id, name: offer.name, discount: offer.discount, end_date: offer.end_date, is_approved: true })),
  ]
  const replyRows = replies.map((reply) => {
    const warnings = findUncitedClaims(reply, products.map((product) => ({ ...product, currency: product.currency || workspaceCurrency })), activeOffers, businessContext)
    if (persuasive && !isPersuasiveClaimAllowed(reply, activeOffers)) warnings.uncitedOffer = true
    const hasWarnings = Object.values(warnings).some(Boolean)
    const needsReview = hasWarnings || customerLanguage.startsWith('darija')
    return {
      user_id: user.id,
      customer_name: privacyMode ? 'Customer' : customerName.slice(0, 160),
      customer_message: privacyMode ? '' : customerMessage,
      customer_message_hash: createHash('sha256').update(customerMessage).digest('hex'),
      privacy_mode: privacyMode,
      generated_by: user.id,
      ai_reply: reply,
      channel,
      tags: ['reply_bot'],
      reply_status: needsReview ? 'needs_review' : 'generated',
      reply_tone: tone.slice(0, 40),
      reply_language: customerLanguage.slice(0, 40),
      reply_sources: replySources,
      reply_warnings: warnings,
      claims_confirmed: !hasWarnings,
    }
  })
  const { data: replyRecords, error: saveError } = await supabase.from('conversations').insert(replyRows).select('*')
  if (saveError) return apiError(ApiErrorCode.SAVE_CONVERSATION_FAILED, 503, undefined, 'Apply the Reply Bot approval and privacy migration, then try again.')

  if (mode === 'ai') {
    await supabase.from('usage_logs').insert({
      user_id: user.id,
      feature: 'generate_reply',
      model,
    })
  }

  return NextResponse.json({
    replies,
    mode,
    model,
    remaining: plan === 'free' ? FREE_REPLY_LIMIT - used - 1 : null,
    usedProducts: products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      currency: p.currency || workspaceCurrency,
      inStock: p.stock_count == null ? undefined : p.stock_count > 0,
    })),
    sources: [
      ...products.map((product) => ({ type: 'product', id: product.id, name: product.name, price: product.price, currency: product.currency || workspaceCurrency, stock_count: product.stock_count })),
      ...(businessProfile?.business_description ? [{ type: 'business_context', name: 'Business profile' }] : []),
      ...activeOffers.map((offer) => ({ type: 'offer', id: offer.id, name: offer.name, discount: offer.discount, end_date: offer.end_date, is_approved: true })),
    ],
    expiredOfferWarning: expiredOffer?.name || null,
    replyRecords,
  })
}

// ──── Helpers ────

function normalizeReplyLanguage(value?: string): 'ar' | 'en' | 'fr' {
  const normalized = value?.trim().toLowerCase()
  if (normalized === 'english' || normalized === 'en') return 'en'
  if (normalized === 'french' || normalized === 'fr') return 'fr'
  return 'ar'
}

function removeUnknownStockFollowUpPromises(reply: string, language: string): string {
  const neutralStockMessage =
    language === 'ar'
      ? 'المخزون الحالي لم يتم تأكيده بعد.'
      : language === 'fr'
        ? 'Le stock actuel n’est pas encore confirmé.'
        : 'The current stock level is not confirmed.'
  const actionPromisePattern = /\b(?:let me|allow me|i(?:['’]ll| will)|we(?:['’]ll| will)|can i)\b|\b(?:je vais|nous allons|je vous (?:tiendrai|tiens|confirmerai))\b|(?:سأ(?:قوم|تحقق|تأكد|تواصل|عود|خبر)|سوف أ(?:قوم|تحقق|تأكد|تواصل|عود|خبر))/iu
  let replacedPromise = false

  return (reply.match(/[^.!?؟]+[.!?؟]?(?:\s+|$)/gu) ?? [reply])
    .map((sentence) => {
      if (!actionPromisePattern.test(sentence)) return sentence
      if (replacedPromise) return ''
      replacedPromise = true
      return `${neutralStockMessage} `
    })
    .join('')
    .trim()
}

async function getBusinessProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  return await supabase
    .from('business_profiles')
    .select(
      'business_name, industry, country, city, target_customers, brand_tone, primary_language, arabic_dialect, business_description, operating_hours, avoid_mentioning, currency, customer_message_retention_days',
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()
}

async function getUserApprovedOffers(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data, error } = await supabase
    .from('approved_offers')
    .select('id, name, discount, start_date, end_date, is_approved')
    .eq('user_id', userId)
    .eq('is_approved', true)
    .limit(50)
  return { data: data ?? [], error }
}

async function getUserProductsForReply(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  selectedProductId?: string,
) {
  let query = supabase
    .from('products')
    .select('id, name, price, currency, stock_count, category, sku, is_active')
    .eq('user_id', userId)
    .eq('is_active', true)

  if (selectedProductId && selectedProductId !== 'all') {
    query = query.eq('id', selectedProductId)
  }

  const { data, error } = await query.order('created_at', { ascending: false }).limit(15)
  return { data: data ?? [], error }
}

function buildReplyPrompt({
  customerMessage,
  tone,
  language,
  businessContext,
  count,
  businessProfile,
  products = [],
  offers = [],
  currency = 'TND',
  persuasive = false,
  darijaScript = 'arabic',
}: {
  customerMessage: string
  tone: string
  language: string
  businessContext: string
  count: number
  businessProfile: Record<string, string | null> | null
  products?: Array<{
    id: string
    name: string
    price: number | null
    currency: string | null
    stock_count: number | null
    category: string | null
  }>
  offers?: Array<{ name: string; discount: string | null; start_date: string; end_date: string; is_approved: boolean }>
  currency?: string
  persuasive?: boolean
  darijaScript?: 'latin' | 'arabic'
}) {
  const productCatalogLines =
    products.length > 0
      ? [
          'Verified Product Catalog (verified facts):',
          ...products.map((p) => {
            const price =
              p.price != null && (p.currency || currency) ? `${p.price} ${p.currency || currency}`.trim() : 'Price not recorded with a currency; do not quote it'
            const stock =
              p.stock_count != null
                ? p.stock_count > 0
                  ? `In stock (${p.stock_count} units)`
                  : 'Out of stock'
                : 'Stock status not recorded; do not claim availability'
            return `- ${p.name}: ${price} | ${stock}${p.category ? ` [Category: ${p.category}]` : ''}`
          }),
        ]
      : ['No catalog products linked.']

  return [
    'Business context:',
    `Business name: ${businessProfile?.business_name ?? 'Not provided'}`,
    `Industry: ${businessProfile?.industry ?? 'Not provided'}`,
    `Location: ${[businessProfile?.city, businessProfile?.country].filter(Boolean).join(', ') || 'Not provided'}`,
    `Brand tone: ${businessProfile?.brand_tone ?? tone}`,
    `Preferred dialect: ${businessProfile?.arabic_dialect ?? 'Not provided'}`,
    businessContext ? `Additional business policies: ${businessContext}` : '',
    `Workspace currency: ${currency || 'Not configured'}. If no currency is configured on a catalog price, do not quote that price.`,
    `Business operating hours: ${businessProfile?.operating_hours ?? 'Not provided'}`,
    `Business topics to avoid: ${businessProfile?.avoid_mentioning ?? 'None provided'}`,
    '',
    ...productCatalogLines,
    'Approved active offers (expired and unapproved offers are omitted):',
    ...(offers.length ? offers.map((offer) => `- ${offer.name}: ${offer.discount || 'offer terms on file'} | expires ${offer.end_date}`) : ['No approved active offers.']),
    '',
    'Customer inquiry message:',
    `"${customerMessage}"`,
    '',
    `Generate exactly ${count} distinct reply suggestions.`,
    `Tone: ${tone}`,
    `Language: ${language === 'ar' ? 'Arabic' : language === 'fr' ? 'French' : 'English'}`,
    ...(language === 'ar' ? [`Arabic dialect: ${businessProfile?.arabic_dialect || 'Tunisian/Maghrebi'}. Write in ${darijaScript === 'latin' ? 'Latin script' : 'Arabic script'} when the customer used Tunisian Darija.`] : []),
    '',
    'CRITICAL ACCURACY & GROUNDING RULES:',
    '- Base your answers on the verified product catalog and policies provided above.',
    '- Product prices are factual only when present above. Do not invent amounts or substitute currency.',
    '- Use discounts only when an approved active offer is listed above. Never invent a discount, guarantee, result, stock claim, or delivery time.',
    '- For Persuasive tone, remain persuasive through wording, not by adding unsupported discounts, promises, guarantees, or delivery dates.',
    ...(persuasive ? ['- Persuasive tone was explicitly selected: the above restriction is mandatory.'] : []),
    '- ONLY quote prices, discounts, and availability that are explicitly verified in the catalog.',
    '- If stock status is not recorded, do not say the product is available or in stock; offer to check with the team.',
    '- If the customer asks for a product or price that is NOT in the catalog, DO NOT guess or invent numbers. Say the detail needs confirmation or ask a brief follow-up question.',
    '- Do not claim that you have contacted the team, checked inventory, placed an order, or will follow up automatically. You are drafting text only; when information is missing, say it needs to be confirmed before replying.',
    '- Keep replies concise, respectful, and ready to send.',
    '- If Arabic, ensure natural phrasing matching the chosen dialect (Egyptian, Khaleeji, Maghrebi, or Modern Standard).',
    '- Vary style across options: direct, warm, detailed.',
    '',
    'Format: Return each reply on its own line, separated by "---" on a line by itself.',
    'Do NOT number them. Do NOT add labels. Just the reply text separated by ---.',
  ]
    .filter(Boolean)
    .join('\n')
}

function parseReplies(
  text: string,
  expectedCount: number,
): string[] {
  if (!text) {
    throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE)
  }

  // Models may emit Markdown separators with surrounding spaces or escape
  // characters, so split on a separator line instead of requiring an exact `\n---\n`.
  const normalizedText = text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]*\\[ \t]*(?=\n)/g, '')
    .trim()

  let replies = normalizedText
    .split(/^\\*\s*-{3,}\s*\\*\s*$/gm)
    .map((r) => r.trim())
    .filter(Boolean)

  // Accept inline separators too, in case the provider ignores the line format.
  if (replies.length < 2) {
    replies = normalizedText
      .split(/\s+\\*-{3,}\\*\s+/)
      .map((r) => r.trim())
      .filter(Boolean)
  }

  // If that didn't work, try splitting by numbered list
  if (replies.length < 2) {
    replies = normalizedText
      .split(/(?:^|\n)\s*\d+[\.\)]\s+/)
      .map((r) => r.trim())
      .filter(Boolean)
  }

  // If still only one, split by double newline
  if (replies.length < 2) {
    replies = normalizedText
      .split(/\n\n+/)
      .map((r) => r.trim())
      .filter(Boolean)
  }

  // Filter out any empty lines or lines consisting of only dashes
  replies = replies
    .map((r) => r.replace(/^(?:(?:option\s*)?#?\d+[.:)]\s*|[-*]\s+)/i, '').trim())
    .filter((r) => r.length > 0 && r !== '---')

  if (replies.length < expectedCount) {
    throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE)
  }

  return replies.slice(0, expectedCount)
}

function demoProviderFallback(model: string) {
  if (!isDemoFallbackAllowed()) {
    throw new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)
  }
  return { generatedText: '', model, mode: 'demo' as const }
}

async function generateWithDeepSeek(prompt: string) {
  const apiKey = process.env.DEEPSEEK_API_KEY
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat'

  if (!apiKey) {
    return demoProviderFallback('deepseek:demo-fallback')
  }

  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.75,
        max_tokens: 1024,
        messages: [
          {
            role: 'system',
            content:
              'You are a MENA-focused customer service assistant for small businesses. Generate concise, professional, culturally appropriate reply suggestions.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    })

    if (!response.ok) throw new Error(await response.text())

    const data = await response.json()
    const generatedText =
      typeof data?.choices?.[0]?.message?.content === 'string'
        ? data.choices[0].message.content.trim()
        : ''

    if (!generatedText) throw new Error('Empty response from DeepSeek.')

    console.log('[DeepSeek/reply] OK | model:', model)
    return { generatedText, model: `deepseek:${model}`, mode: 'ai' as const }
  } catch (error) {
    console.error('[DeepSeek/reply] error:', error)
    return demoProviderFallback(`deepseek:${model}:demo-fallback`)
  }
}

async function generateWithOpenRouter(prompt: string) {
  const apiKey = process.env.OPENROUTER_API_KEY
  const model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free'

  if (!apiKey) {
    return demoProviderFallback('openrouter:demo-fallback')
  }

  const makeRequest = () =>
    fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        'X-Title': 'MENA AI',
      },
      body: JSON.stringify({
        model,
        temperature: 0.75,
        messages: [
          {
            role: 'system',
            content:
              'You are a MENA-focused customer service assistant for small businesses. Generate concise, professional, culturally appropriate reply suggestions.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    })

  try {
    let response = await makeRequest()

    if (response.status === 429) {
      console.warn('[OpenRouter/reply] Rate limited (429), retrying in 3s...')
      await new Promise((r) => setTimeout(r, 3000))
      response = await makeRequest()
    }

    if (!response.ok) throw new Error(await response.text())

    const data = await response.json()
    const generatedText =
      typeof data?.choices?.[0]?.message?.content === 'string'
        ? data.choices[0].message.content.trim()
        : ''

    if (!generatedText) throw new Error('Empty response from OpenRouter.')

    return { generatedText, model: `openrouter:${model}`, mode: 'ai' as const }
  } catch (error) {
    console.error('[OpenRouter/reply] error:', error)
    return demoProviderFallback(`openrouter:${model}:demo-fallback`)
  }
}

async function generateWithOllama(prompt: string) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
  const model = process.env.OLLAMA_MODEL || 'llama3.2'

  try {
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        system:
          'You are a MENA-focused customer service assistant for small businesses. Generate concise, professional, culturally appropriate reply suggestions.',
        prompt,
      }),
    })

    if (!response.ok) throw new Error(await response.text())

    const data = await response.json()
    const generatedText = typeof data.response === 'string' ? data.response.trim() : ''
    if (!generatedText) throw new Error('Empty response from Ollama.')

    return { generatedText, model: `ollama:${model}`, mode: 'ai' as const }
  } catch {
    return demoProviderFallback(`ollama:${model}:demo-fallback`)
  }
}

async function generateWithOpenAI(prompt: string) {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini'
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return demoProviderFallback('openai:demo-fallback')
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.75,
        messages: [
          {
            role: 'system',
            content:
              'You are a MENA-focused customer service assistant for small businesses. Generate concise, professional, culturally appropriate reply suggestions.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    })

    if (!response.ok) throw new Error(await response.text())

    const data = await response.json()
    const generatedText =
      typeof data?.choices?.[0]?.message?.content === 'string'
        ? data.choices[0].message.content.trim()
        : ''

    if (!generatedText) throw new Error('Empty response from OpenAI.')

    return { generatedText, model: `openai:${model}`, mode: 'ai' as const }
  } catch {
    return demoProviderFallback(`openai:${model}:demo-fallback`)
  }
}

async function generateWithGroq(prompt: string) {
  const apiKey = process.env.GROQ_API_KEY
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b'

  if (!apiKey) {
    return demoProviderFallback('groq:demo-fallback')
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.75,
        max_tokens: 1024,
        messages: [
          {
            role: 'system',
            content:
              'You are a MENA-focused customer service assistant for small businesses. Generate concise, professional, culturally appropriate reply suggestions.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    })

    if (!response.ok) throw new Error(await response.text())

    const data = await response.json()
    const generatedText =
      typeof data?.choices?.[0]?.message?.content === 'string'
        ? data.choices[0].message.content.trim()
        : ''

    if (!generatedText) throw new Error('Empty response from Groq.')

    console.log('[Groq/reply] OK | model:', model)
    return { generatedText, model: `groq:${model}`, mode: 'ai' as const }
  } catch (error) {
    console.error('[Groq/reply] error:', error)
    return demoProviderFallback(`groq:${model}:demo-fallback`)
  }
}

async function generateWithGeminiReply(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'

  if (!apiKey) {
    return demoProviderFallback('gemini:demo-fallback')
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          systemInstruction: {
            parts: [
              {
                text: 'You are a MENA-focused customer service assistant for small businesses. Generate concise, professional, culturally appropriate reply suggestions.',
              },
            ],
          },
          generationConfig: { temperature: 0.75, maxOutputTokens: 1024 },
        }),
      },
    )

    if (!response.ok) throw new Error(await response.text())

    const data = await response.json()
    const generatedText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? ''

    if (!generatedText) throw new Error('Empty response from Gemini.')

    return { generatedText, model: `gemini:${model}`, mode: 'ai' as const }
  } catch (error) {
    console.error('[Gemini/reply] error:', error)
    return demoProviderFallback(`gemini:${model}:demo-fallback`)
  }
}

function isValidAIResponse(text: string | null | undefined): boolean {
  if (!text || typeof text !== 'string') return false
  const trimmed = text.trim()
  if (trimmed.length === 0) return false
  
  // Check if it looks like an HTML page
  if (trimmed.toLowerCase().startsWith('<!doctype') || trimmed.toLowerCase().startsWith('<html')) {
    return false
  }

  // Check if it is a JSON error object
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && (parsed.error || parsed.message || parsed.errorMessage)) {
        return false
      }
    } catch {
      // Not valid JSON, which is fine since we expected raw text anyway
    }
  }

  return true
}
