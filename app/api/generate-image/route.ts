import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { enforceIpRateLimit, enforceUserRateLimit } from '@/lib/rate-limit'
import { AiProviderError } from '@/lib/ai-provider-error'
import { handleAiRouteError } from '@/lib/ai-route-helpers'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { finishAiRun, startAiRun } from '@/lib/ai/run-tracking'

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

  const apiToken = process.env.CLOUDFLARE_API_TOKEN
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID

  if (!apiToken || !accountId) {
    return apiError(ApiErrorCode.AI_CONFIGURATION_ERROR, 503)
  }

  const runCreation = await startAiRun(supabase, {
    ownerId: user.id,
    workflow: 'generate_image',
    provider: 'cloudflare',
    promptVersion: 'visual-studio-scene-v1',
    schemaVersion: 'image-data-uri-v1',
  })
  if (runCreation.error || !runCreation.id) {
    console.error('[Cloudflare image] AI run tracking setup failed:', runCreation.error?.code)
    return NextResponse.json({ error: 'Apply supabase/migrations/20261124_add_ai_run_tracking.sql, then retry.' }, { status: 503 })
  }
  const aiRunId = runCreation.id
  const generationStartedAt = Date.now()

  const styleEnhancer = STYLE_ENHANCERS[style] || STYLE_ENHANCERS.modern
  const enhancedPrompt = [
    prompt,
    styleEnhancer,
    'Create a polished commercial product photograph for a social media campaign. Keep the product as the clear hero and preserve its real-world shape and proportions. Use a clean, intentional composition with uncluttered negative space near the top for a headline added later. Do not render words, letters, numbers, logos, labels, watermarks, or typography; use blank unbranded packaging wherever a label is visible.',
  ].join('. ')

  try {
    const images: string[] = []
    let variationWarning: string | null = null
    for (let index = 0; index < variations; index += 1) {
    const variationPrompt = variations > 1 ? `${enhancedPrompt}. Variation ${index + 1}: make a distinct but on-brand composition.` : enhancedPrompt
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${encodeURIComponent(CLOUDFLARE_IMAGE_MODEL).replaceAll('%2F', '/')}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: variationPrompt, steps: 4 }),
      },
    )

    if (!response.ok) {
      if (images.length > 0) {
        variationWarning = `Generated ${images.length} of ${variations} requested variations. You can keep using the images that completed.`
        break
      }
      if (response.status === 429) {
        await finishAiRun(supabase, user.id, aiRunId, {
          status: 'failed', latencyMs: Date.now() - generationStartedAt, outputCount: 0,
          errorCode: ApiErrorCode.AI_PROVIDER_RATE_LIMIT,
        })
        return apiError(ApiErrorCode.AI_PROVIDER_RATE_LIMIT, 429)
      }
      console.error('[Cloudflare image] provider request failed:', response.status)
      const errorCode = response.status === 400 || response.status === 401 || response.status === 403
        ? ApiErrorCode.AI_CONFIGURATION_ERROR
        : ApiErrorCode.GENERATE_IMAGE_FAILED
      await finishAiRun(supabase, user.id, aiRunId, {
        status: 'failed', latencyMs: Date.now() - generationStartedAt, outputCount: 0, errorCode,
      })
      return apiError(errorCode, errorCode === ApiErrorCode.AI_CONFIGURATION_ERROR ? 503 : 502)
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

    images.push(`data:image/jpeg;base64,${image}`)
    const { error: usageError } = await supabase.from('usage_logs').insert({
      user_id: user.id,
      ai_run_id: aiRunId,
      feature: 'generate_image',
      model: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
    })
    if (usageError) {
      console.error('[Cloudflare image] usage log insert failed:', usageError.code, usageError.message)
      await finishAiRun(supabase, user.id, aiRunId, {
        status: 'completed', modelVersion: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
        latencyMs: Date.now() - generationStartedAt, outputCount: images.length,
        validationCodes: ['usage_log_failed'], resultSaved: false,
      })
      return NextResponse.json({ error: 'Image quota tracking is unavailable. Apply supabase/migrations/20261121_visual_image_usage.sql in Supabase, then retry.' }, { status: 503 })
    }
    }

    await finishAiRun(supabase, user.id, aiRunId, {
      status: 'completed',
      modelVersion: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
      latencyMs: Date.now() - generationStartedAt,
      outputCount: images.length,
      validationCodes: variationWarning ? ['partial_variations'] : [],
      resultSaved: false,
    })

    return NextResponse.json({
      url: images[0],
      urls: images,
      remaining: Math.max(0, limit - used - images.length),
      limit,
      used: used + images.length,
      warning: variationWarning,
      mode: 'ai',
      model: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
      runId: aiRunId,
    })
  } catch (error) {
    console.error('[Cloudflare image] generation failed')
    await finishAiRun(supabase, user.id, aiRunId, {
      status: 'failed',
      modelVersion: `cloudflare:${CLOUDFLARE_IMAGE_MODEL}`,
      latencyMs: Date.now() - generationStartedAt,
      outputCount: 0,
      errorCode: error instanceof AiProviderError ? error.code : ApiErrorCode.GENERATE_IMAGE_FAILED,
    })
    return handleAiRouteError(
      error instanceof AiProviderError
        ? error
        : new AiProviderError(ApiErrorCode.GENERATE_IMAGE_FAILED),
    )
  }
}
