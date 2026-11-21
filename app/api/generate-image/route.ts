import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import { AiProviderError } from '@/lib/ai-provider-error'
import { handleAiRouteError } from '@/lib/ai-route-helpers'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

type GenerateImageRequest = {
  prompt?: string
  style?: string
}

const STYLE_ENHANCERS: Record<string, string> = {
  minimalist:
    'minimalist composition, clean background, soft natural lighting, modern aesthetic, high-quality social media photography',
  traditional:
    'traditional Middle Eastern aesthetic, warm golden tones, ornate patterns, cultural motifs, high-quality social media photography',
  modern:
    'modern contemporary style, bold colors, sleek design, urban feel, high-quality social media photography',
  luxury:
    'luxury premium aesthetic, elegant composition, rich textures, gold accents, marble surfaces, high-quality social media photography',
}

const CLOUDFLARE_IMAGE_MODEL =
  process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell'

export async function POST(request: Request) {
  const ipRateLimit = await enforceIpRateLimit(request, 'generateImage')
  if (ipRateLimit) return ipRateLimit

  let body: GenerateImageRequest
  try {
    const parsedBody: unknown = await request.json()
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    body = parsedBody as GenerateImageRequest
  } catch {
    return apiError(ApiErrorCode.INVALID_JSON, 400)
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
  const style = typeof body.style === 'string' ? body.style.toLowerCase() : 'modern'

  if (!prompt) {
    return apiError(ApiErrorCode.PROMPT_REQUIRED, 400)
  }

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

  const userRateLimit = await enforceUserRateLimit(user.id, 'generateImage')
  if (userRateLimit) return userRateLimit

  const apiToken = process.env.CLOUDFLARE_API_TOKEN
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID

  if (!apiToken || !accountId) {
    return apiError(ApiErrorCode.AI_CONFIGURATION_ERROR, 503)
  }

  const styleEnhancer = STYLE_ENHANCERS[style] || STYLE_ENHANCERS.modern
  const enhancedPrompt = `${prompt}. ${styleEnhancer}`

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${encodeURIComponent(CLOUDFLARE_IMAGE_MODEL).replaceAll('%2F', '/')}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: enhancedPrompt, steps: 4 }),
      },
    )

    if (!response.ok) {
      if (response.status === 429) return apiError(ApiErrorCode.AI_PROVIDER_RATE_LIMIT, 429)
      console.error('[Cloudflare image] provider request failed:', response.status)
      return apiError(
        response.status === 400 || response.status === 401 || response.status === 403
          ? ApiErrorCode.AI_CONFIGURATION_ERROR
          : ApiErrorCode.GENERATE_IMAGE_FAILED,
        response.status === 400 || response.status === 401 || response.status === 403 ? 503 : 502,
      )
    }

    const data = await response.json()
    const image =
      typeof data?.result?.image === 'string'
        ? data.result.image
        : typeof data?.image === 'string'
          ? data.image
          : null

    if (!image) {
      throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE, 'Cloudflare returned no image data.')
    }

    await supabase.from('usage_logs').insert({
      user_id: user.id,
      feature: 'generate_image',
      model: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
    })

    return NextResponse.json({
      url: `data:image/jpeg;base64,${image}`,
      mode: 'ai',
      model: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
    })
  } catch (error) {
    console.error('[Cloudflare image] generation failed')
    return handleAiRouteError(
      error instanceof AiProviderError
        ? error
        : new AiProviderError(ApiErrorCode.GENERATE_IMAGE_FAILED),
    )
  }
}
