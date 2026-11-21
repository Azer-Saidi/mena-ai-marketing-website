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
  size?: string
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

const ASPECT_RATIOS: Record<string, string> = {
  square: '1:1',
  portrait: '3:4',
  landscape: '4:3',
  story: '9:16',
}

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
  const size = typeof body.size === 'string' ? body.size.toLowerCase() : 'square'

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

  const apiKey = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-lite-image'

  if (!apiKey) {
    return apiError(ApiErrorCode.AI_CONFIGURATION_ERROR, 503)
  }

  const styleEnhancer = STYLE_ENHANCERS[style] || STYLE_ENHANCERS.modern
  const enhancedPrompt = `${prompt}. ${styleEnhancer}`
  const aspectRatio = ASPECT_RATIOS[size] || ASPECT_RATIOS.square

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: enhancedPrompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: { aspectRatio, imageSize: '1K' },
          },
        }),
      },
    )

    if (!response.ok) {
      if (response.status === 429) return apiError(ApiErrorCode.AI_PROVIDER_RATE_LIMIT, 429)
      console.error('[Gemini image] provider request failed:', response.status)
      return apiError(
        response.status === 400 || response.status === 401 || response.status === 403
          ? ApiErrorCode.AI_CONFIGURATION_ERROR
          : ApiErrorCode.GENERATE_IMAGE_FAILED,
        response.status === 400 || response.status === 401 || response.status === 403 ? 503 : 502,
      )
    }

    const data = await response.json()
    const imageParts = Array.isArray(data?.candidates)
      ? data.candidates.flatMap((candidate: { content?: { parts?: unknown[] } }) => candidate.content?.parts ?? [])
      : []
    const imagePart = imageParts.find(
      (part: unknown): part is { inlineData: { data: string; mimeType?: string } } =>
        typeof part === 'object' &&
        part !== null &&
        'inlineData' in part &&
        typeof part.inlineData === 'object' &&
        part.inlineData !== null &&
        'data' in part.inlineData &&
        typeof part.inlineData.data === 'string',
    )

    if (!imagePart) {
      throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE, 'Gemini returned no image data.')
    }

    await supabase.from('usage_logs').insert({
      user_id: user.id,
      feature: 'generate_image',
      model: `google:${model}`,
    })

    return NextResponse.json({
      url: `data:${imagePart.inlineData.mimeType || 'image/png'};base64,${imagePart.inlineData.data}`,
      mode: 'ai',
      model: `google:${model}`,
    })
  } catch (error) {
    console.error('[Gemini image] generation failed')
    return handleAiRouteError(
      error instanceof AiProviderError
        ? error
        : new AiProviderError(ApiErrorCode.GENERATE_IMAGE_FAILED),
    )
  }
}
