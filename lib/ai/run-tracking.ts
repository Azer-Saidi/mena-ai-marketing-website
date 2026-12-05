import { createClient } from '@/lib/supabase/server'

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

export type AiRunStatus = 'completed' | 'failed'

export async function startAiRun(
  supabase: SupabaseClient,
  input: {
    ownerId: string
    workflow: 'generate_post' | 'generate_reply' | 'generate_image'
    provider: string
    promptVersion: string
    schemaVersion: string
  },
): Promise<{ id: string | null; error: { code: string } | null }> {
  const { data, error } = await supabase
    .from('ai_runs')
    .insert({
      owner_id: input.ownerId,
      workflow: input.workflow,
      provider: input.provider,
      prompt_version: input.promptVersion,
      schema_version: input.schemaVersion,
      status: 'running',
    })
    .select('id')
    .single()
  return { id: data?.id ?? null, error: error ? { code: error.code } : null }
}

export async function finishAiRun(
  supabase: SupabaseClient,
  ownerId: string,
  runId: string,
  input: {
    status: AiRunStatus
    modelVersion?: string | null
    latencyMs: number
    outputCount: number
    validationCodes?: string[]
    errorCode?: string | null
    resultSaved?: boolean
    inputTokens?: number | null
    outputTokens?: number | null
  },
): Promise<boolean> {
  const updateRun = (payload: Record<string, unknown>) => supabase
    .from('ai_runs')
    .update(payload)
    .eq('id', runId)
    .eq('owner_id', ownerId)

  const payload = {
    status: input.status,
    model_version: input.modelVersion ?? null,
    latency_ms: Math.max(0, Math.round(input.latencyMs)),
    ...(input.inputTokens != null && input.outputTokens != null ? {
      input_tokens: Math.max(0, Math.round(input.inputTokens)),
      output_tokens: Math.max(0, Math.round(input.outputTokens)),
    } : {}),
    output_count: input.outputCount,
    validation_codes: input.validationCodes ?? [],
    error_code: input.errorCode ?? null,
    result_saved: input.resultSaved ?? false,
    completed_at: new Date().toISOString(),
  }
  let { error } = await updateRun(payload)
  if (error && input.inputTokens != null && input.outputTokens != null && ['PGRST204', '42703'].includes(error.code)) {
    const legacyPayload = Object.fromEntries(
      Object.entries(payload).filter(([key]) => key !== 'input_tokens' && key !== 'output_tokens'),
    )
    const validationCodes = Array.isArray(payload.validation_codes) ? payload.validation_codes : []
    const fallback = await updateRun({
      ...legacyPayload,
      validation_codes: [...validationCodes, 'token_usage_schema_missing'],
    })
    error = fallback.error
  }
  if (error) console.error('[ai-runs] Could not finalize run:', error.code)
  return !error
}
