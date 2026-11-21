import { NextResponse } from 'next/server'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDemoFallbackAllowed } from '@/lib/ai-config'
import { assertAiConfigured, handleAiRouteError } from '@/lib/ai-route-helpers'
import { AiProviderError } from '@/lib/ai-provider-error'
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

const SIZE_MAP: Record<string, string> = {
  square: '1024x1024',
  portrait: '768x1024',
  landscape: '1024x768',
  story: '576x1024',
}

const DEMO_IMAGES = [
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1024&h=1024&fit=crop',
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1024&h=1024&fit=crop',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1024&h=1024&fit=crop',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=1024&h=1024&fit=crop',
]

export async function POST(request: Request) {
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

  const apiKey = process.env.SILICONFLOW_API_KEY
  const model = process.env.SILICONFLOW_MODEL || 'black-forest-labs/FLUX.1-schnell'

  if (!apiKey) {
    try {
      assertAiConfigured(false)
      const demoUrl = DEMO_IMAGES[Math.floor(Math.random() * DEMO_IMAGES.length)]
      return NextResponse.json({
        url: demoUrl,
        mode: 'demo',
        model: 'demo:no-api-key',
        ...apiWarningFields(
          ApiWarningCode.SILICONFLOW_NOT_CONFIGURED,
          undefined,
          'SiliconFlow API key not configured.',
        ),
      })
    } catch (error) {
      return handleAiRouteError(error)
    }
  }

  const styleEnhancer = STYLE_ENHANCERS[style] || STYLE_ENHANCERS.modern
  const enhancedPrompt = `${prompt}. ${styleEnhancer}`
  const imageSize = SIZE_MAP[size] || SIZE_MAP.square

  try {
    const response = await fetch('https://api.siliconflow.cn/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt: enhancedPrompt,
        image_size: imageSize,
        batch_size: 1,
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      throw new Error(`SiliconFlow error ${response.status}: ${errText}`)
    }

    const data = await response.json()
    const imageUrl = data?.images?.[0]?.url || data?.data?.[0]?.url

    if (!imageUrl) {
      throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE, 'SiliconFlow returned no image URL.')
    }

    await supabase.from('usage_logs').insert({
      user_id: user.id,
      feature: 'generate_image',
      model: `siliconflow:${model}`,
    })

    return NextResponse.json({
      url: imageUrl,
      mode: 'ai',
      model: `siliconflow:${model}`,
    })
  } catch (error) {
    console.error('[SiliconFlow] generation error:', error)

    if (!isDemoFallbackAllowed()) {
      return handleAiRouteError(
        error instanceof AiProviderError
          ? error
          : new AiProviderError(ApiErrorCode.GENERATE_IMAGE_FAILED),
      )
    }

    const demoUrl = DEMO_IMAGES[Math.floor(Math.random() * DEMO_IMAGES.length)]
    return NextResponse.json({
      url: demoUrl,
      mode: 'demo',
      model: `siliconflow:${model}:demo-fallback`,
      ...apiWarningFields(ApiWarningCode.DEMO_IMAGE),
    })
  }
}
