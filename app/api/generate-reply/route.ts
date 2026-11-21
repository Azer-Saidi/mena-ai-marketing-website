import { NextResponse } from 'next/server'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDemoFallbackAllowed } from '@/lib/ai-config'
import { handleAiRouteError, rejectDemoMode } from '@/lib/ai-route-helpers'
import { AiProviderError } from '@/lib/ai-provider-error'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'

type GenerateReplyRequest = {
  customerMessage?: string
  tone?: string
  language?: string
  businessContext?: string
  count?: number
  productId?: string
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
  const count = Math.min(Math.max(body.count ?? 3, 1), 4)

  if (!customerMessage) {
    return apiError(ApiErrorCode.CUSTOMER_MESSAGE_REQUIRED, 400)
  }

  const ipRateLimit = await enforceIpRateLimit(request, 'generateReply')
  if (ipRateLimit) return ipRateLimit

  if (!isSupabaseConfigured) {
    if (!isDemoFallbackAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    const demoUsedProducts = [
      { id: 'demo-1', name: 'Pistachio Cheesecake', price: 320, currency: 'EGP', inStock: true },
      { id: 'demo-2', name: 'Chocolate Fudge Cake', price: 250, currency: 'EGP', inStock: true },
    ]
    return NextResponse.json({
      replies: generateDemoReplies({ customerMessage, tone, language }).slice(0, count),
      mode: 'demo',
      model: 'demo:supabase-not-configured',
      remaining: null,
      usedProducts: demoUsedProducts,
      ...apiWarningFields(ApiWarningCode.DEMO_SUPABASE_REPLY),
    })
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
  const plan = await getUserPlan(supabase, user.id)
  const usageCount = await getMonthlyUsageCount(supabase, user.id)

  if (plan === 'free' && usageCount >= FREE_REPLY_LIMIT) {
    return apiError(
      ApiErrorCode.FREE_PLAN_REPLY_LIMIT,
      429,
      { limit: FREE_REPLY_LIMIT },
      `Free plan limit reached: ${FREE_REPLY_LIMIT} AI replies this month.`,
    )
  }

  const businessProfile = await getBusinessProfile(supabase, user.id)
  const products = await getUserProductsForReply(supabase, user.id, productId)

  const prompt = buildReplyPrompt({
    customerMessage,
    tone,
    language,
    businessContext,
    count,
    businessProfile,
    products,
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
    (product) =>
      product.stock_count == null &&
      (product.id === productId || customerMessageLower.includes(product.name.toLocaleLowerCase())),
  )
  if (selectedProductHasUnknownStock) {
    replies = replies.map((reply) => removeUnknownStockFollowUpPromises(reply, language))
  }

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
    remaining: plan === 'free' ? FREE_REPLY_LIMIT - usageCount - 1 : null,
    usedProducts: products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      currency: p.currency,
      inStock: p.stock_count == null ? undefined : p.stock_count > 0,
    })),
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
  const actionClausePattern = /(?:\b(?:let me|allow me|i(?:['’]ll| will)|we(?:['’]ll| will)|can i)\b|\b(?:je vais|nous allons|je vous (?:tiendrai|tiens|confirmerai))\b|(?:سأ(?:قوم|تحقق|تأكد|تواصل|عود|خبر)|سوف أ(?:قوم|تحقق|تأكد|تواصل|عود|خبر)))[^.!?؟]*/giu

  return reply.replace(actionClausePattern, (_actionClause, offset: number, text: string) => {
    const leadIn = text
      .slice(0, offset)
      .replace(/(?:,?\s+)?(?:so|and|but)\s*$/i, '')
      .trim()
      .replace(/[\s,;:—–-]+$/u, '')

    return leadIn ? `${leadIn}; ${neutralStockMessage}` : neutralStockMessage
  })
}

async function getUserPlan(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase.from('profiles').select('plan').eq('id', userId).maybeSingle()
  return data?.plan === 'pro' || data?.plan === 'agency' ? data.plan : 'free'
}

async function getMonthlyUsageCount(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const startOfMonth = new Date()
  startOfMonth.setUTCDate(1)
  startOfMonth.setUTCHours(0, 0, 0, 0)

  const { count } = await supabase
    .from('usage_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('feature', 'generate_reply')
    .gte('created_at', startOfMonth.toISOString())

  return count ?? 0
}

async function getBusinessProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const { data } = await supabase
    .from('business_profiles')
    .select(
      'business_name, industry, country, city, target_customers, brand_tone, primary_language, arabic_dialect, business_description',
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return data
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

  const { data } = await query.order('created_at', { ascending: false }).limit(15)
  return data ?? []
}

function buildReplyPrompt({
  customerMessage,
  tone,
  language,
  businessContext,
  count,
  businessProfile,
  products = [],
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
}) {
  const productCatalogLines =
    products.length > 0
      ? [
          'Verified Product Catalog (verified facts):',
          ...products.map((p) => {
            const price =
              p.price != null ? `${p.price} ${p.currency || ''}`.trim() : 'Price upon request'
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
    '',
    ...productCatalogLines,
    '',
    'Customer inquiry message:',
    `"${customerMessage}"`,
    '',
    `Generate exactly ${count} distinct reply suggestions.`,
    `Tone: ${tone}`,
    `Language: ${language === 'ar' ? 'Arabic' : language === 'fr' ? 'French' : 'English'}`,
    '',
    'CRITICAL ACCURACY & GROUNDING RULES:',
    '- Base your answers on the verified product catalog and policies provided above.',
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

function generateDemoReplies({
  customerMessage,
  tone,
  language,
}: {
  customerMessage: string
  tone: string
  language: string
}): string[] {
  if (language === 'ar') {
    return [
      `أهلاً وسهلاً! شكراً لتواصلك معنا. بخصوص "${customerMessage.slice(0, 40)}..." — نعم متوفر! تقدر تطلب الحين وسنوصلك في أسرع وقت.`,
      `مرحبا! يسعدنا خدمتك. خلني أتأكد من التفاصيل وأرد عليك خلال دقائق إن شاء الله.`,
      `هلا! استلمنا رسالتك. لو تبي تفاصيل أكثر أو عندك سؤال ثاني، لا تتردد تراسلنا.`,
    ]
  }
  if (language === 'fr') {
    return [
      `Bonjour ! Merci pour votre message. Concernant « ${customerMessage.slice(0, 40)}... » — oui, c’est disponible ! N’hésitez pas à commander.`,
      `Bonjour ! Avec plaisir. Je vérifie les détails et je reviens vers vous dans quelques minutes.`,
      `Bonjour ! Message bien reçu. Si vous avez d’autres questions, écrivez-nous sans hésiter.`,
    ]
  }
  return [
    `Hi there! Thanks for reaching out. Regarding "${customerMessage.slice(0, 40)}..." — yes, that's available! Feel free to place your order anytime.`,
    `Hello! Happy to help. Let me confirm the details and get back to you within a few minutes.`,
    `Hey! We received your message. If you need more details or have other questions, don't hesitate to ask.`,
  ]
}

// ──── AI Providers ────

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
