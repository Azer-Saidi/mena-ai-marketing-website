import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import { AiProviderError } from '@/lib/ai-provider-error'
import { handleAiRouteError } from '@/lib/ai-route-helpers'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { finishAiRun, startAiRun } from '@/lib/ai/run-tracking'
import { redactSensitiveText } from '@/lib/ai/redact-customer-text.mjs'
import { generateCloudflareImages, getCloudflareImageModel, isCloudflareImageConfigured } from '@/lib/ai/image-provider'

type GenerateImageRequest = {
  prompt?: string
  style?: string
  variations?: number
}

const IMAGE_LIMITS = { free: 10, pro: 100, agency: 500 } as const

export async function GET() {
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  const monthStart = new Date()
  monthStart.setUTCDate(1)
  monthStart.setUTCHours(0, 0, 0, 0)
  const [{ data: profile, error: profileError }, { count, error: usageError }] = await Promise.all([
    supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle(),
    supabase.from('usage_logs').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('feature', 'generate_image').gte('created_at', monthStart.toISOString()),
  ])
  if (profileError || usageError) {
    console.error('[Cloudflare image] quota lookup failed:', profileError?.code ?? usageError?.code)
    return NextResponse.json({ error: 'Image quota tracking is unavailable. Check the Supabase profiles and usage_logs setup, then retry.' }, { status: 503 })
  }
  const plan: keyof typeof IMAGE_LIMITS = profile?.plan === 'pro' || profile?.plan === 'agency' ? profile.plan : 'free'
  const limit = IMAGE_LIMITS[plan]
  const used = count ?? 0
  return NextResponse.json({ plan, limit, used, remaining: Math.max(0, limit - used) })
}

const STYLE_ENHANCERS: Record<string, string> = {
  minimalist: 'minimalist studio set, soft daylight, restrained palette, clean surfaces',
  traditional: 'refined MENA-inspired set, warm light, subtle geometric craft details, culturally respectful styling',
  modern: 'contemporary campaign set, confident color, crisp studio lighting, editorial composition',
  luxury: 'premium campaign set, rich tactile materials, controlled highlights, elegant shadows',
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
  const variations = body.variations === 4 ? 4 : 1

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

  const monthStart = new Date()
  monthStart.setUTCDate(1)
  monthStart.setUTCHours(0, 0, 0, 0)
  const [{ data: profile, error: profileError }, { count: usageCount, error: usageError }] = await Promise.all([
    supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle(),
    supabase.from('usage_logs').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('feature', 'generate_image').gte('created_at', monthStart.toISOString()),
  ])
  if (profileError || usageError) {
    console.error('[Cloudflare image] quota lookup failed:', profileError?.code ?? usageError?.code)
    return NextResponse.json({ error: 'Image quota tracking is unavailable. Check the Supabase profiles and usage_logs setup, then retry.' }, { status: 503 })
  }
  const plan: keyof typeof IMAGE_LIMITS = profile?.plan === 'pro' || profile?.plan === 'agency' ? profile.plan : 'free'
  const limit = IMAGE_LIMITS[plan]
  const used = usageCount ?? 0
  if (used + variations > limit) {
    return NextResponse.json({ error: 'IMAGE_QUOTA_EXHAUSTED', limit, used, remaining: Math.max(0, limit - used) }, { status: 429 })
  }

  if (!isCloudflareImageConfigured()) {
    return apiError(ApiErrorCode.AI_CONFIGURATION_ERROR, 503)
  }

  const runCreation = await startAiRun(supabase, {
    ownerId: user.id,
    workflow: 'generate_image',
    provider: 'cloudflare',
    promptVersion: 'visual-studio-scene-v2-pii-minimized',
    schemaVersion: 'image-data-uri-v1',
  })
  if (runCreation.error || !runCreation.id) {
    console.error('[Cloudflare image] AI run tracking setup failed:', runCreation.error?.code)
    return NextResponse.json({ error: 'Apply supabase/migrations/20261124_add_ai_run_tracking.sql, then retry.' }, { status: 503 })
  }
  const aiRunId = runCreation.id
  const generationStartedAt = Date.now()
  const imageModel = getCloudflareImageModel()

  const styleEnhancer = STYLE_ENHANCERS[style] || STYLE_ENHANCERS.modern
  const enhancedPrompt = [
    prompt,
    styleEnhancer,
    'Create a polished commercial product photograph for a social media campaign. Keep the product as the clear hero and preserve its real-world shape and proportions. Use a clean, intentional composition with uncluttered negative space near the top for a headline added later. Do not render words, letters, numbers, logos, labels, watermarks, or typography; use blank unbranded packaging wherever a label is visible.',
  ].join('. ')
  const promptRedaction = redactSensitiveText(enhancedPrompt)
  const promptRedactionCodes = promptRedaction.redactedCategories.map((category) => `prompt_${category}`)
  const imagePrompt = promptRedaction.text
    .replace(/\[(?:EMAIL|PHONE|ADDRESS|ORDER_REFERENCE)_REDACTED\]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()

  try {
    const generated = await generateCloudflareImages({
      prompt: imagePrompt,
      size: 'auto',
      count: variations,
    })
    const images = generated.images

    for (let imageIndex = 0; imageIndex < images.length; imageIndex += 1) {
      const { error: usageError } = await supabase.from('usage_logs').insert({
        user_id: user.id,
        ai_run_id: aiRunId,
        feature: 'generate_image',
        model: generated.model,
      })
      if (usageError) {
        console.error('[Cloudflare image] usage log insert failed:', usageError.code)
        await finishAiRun(supabase, user.id, aiRunId, {
          status: 'completed', modelVersion: generated.model,
          latencyMs: Date.now() - generationStartedAt, outputCount: images.length,
          validationCodes: [...promptRedactionCodes, 'usage_log_failed'], resultSaved: false,
        })
        return NextResponse.json({ error: 'Image quota tracking is unavailable. Apply supabase/migrations/20261121_visual_image_usage.sql in Supabase, then retry.' }, { status: 503 })
      }
    }

    await finishAiRun(supabase, user.id, aiRunId, {
      status: 'completed',
      modelVersion: generated.model,
      latencyMs: Date.now() - generationStartedAt,
      outputCount: images.length,
      validationCodes: [...promptRedactionCodes, ...(generated.warning ? ['partial_variations'] : [])],
      resultSaved: false,
    })

    return NextResponse.json({
      url: images[0],
      urls: images,
      remaining: Math.max(0, limit - used - images.length),
      limit,
      used: used + images.length,
      warning: generated.warning,
      mode: 'ai',
      model: generated.model,
      runId: aiRunId,
    })
  } catch (error) {
    console.error('[Cloudflare image] generation failed')
    await finishAiRun(supabase, user.id, aiRunId, {
      status: 'failed',
      modelVersion: imageModel,
      latencyMs: Date.now() - generationStartedAt,
      outputCount: 0,
      validationCodes: promptRedactionCodes,
      errorCode: error instanceof AiProviderError ? error.code : ApiErrorCode.GENERATE_IMAGE_FAILED,
    })
    return handleAiRouteError(
      error instanceof AiProviderError
        ? error
        : new AiProviderError(ApiErrorCode.GENERATE_IMAGE_FAILED),
    )
  }
}
