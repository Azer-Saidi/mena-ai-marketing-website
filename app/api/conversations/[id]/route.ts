import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { findUncitedClaims, isPersuasiveClaimAllowed } from '@/lib/reply-bot/rules.mjs'

type RouteContext = { params: Promise<{ id: string }> }

async function getOwnerContext() {
  if (!isSupabaseConfigured) return { error: apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503) }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: apiError(ApiErrorCode.AUTH_REQUIRED, 401) }
  return { supabase, user }
}

async function audit(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, id: string, eventType: 'approved' | 'edited' | 'sent' | 'deleted', metadata: Record<string, unknown> = {}) {
  const { error } = await supabase.from('reply_audit_events').insert({
    user_id: userId,
    conversation_id: id,
    event_type: eventType,
    actor_id: userId,
    metadata,
  })
  if (error) throw error
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const context = await getOwnerContext()
  if ('error' in context) return context.error
  const { id } = await params
  try {
    const { data: existing, error: fetchError } = await context.supabase.from('conversations').select('id').eq('id', id).eq('user_id', context.user.id).single()
    if (fetchError || !existing) return apiError(ApiErrorCode.DELETE_CONVERSATION_FAILED, 404)
    await audit(context.supabase, context.user.id, id, 'deleted')
    const { error } = await context.supabase.from('conversations').delete().eq('id', id).eq('user_id', context.user.id)
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch {
    return apiError(ApiErrorCode.DELETE_CONVERSATION_FAILED, 500)
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const context = await getOwnerContext()
  if ('error' in context) return context.error
  const { id } = await params

  try {
    const parsedBody: unknown = await request.json().catch(() => null)
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    const body = parsedBody as { action?: unknown; aiReply?: unknown; claimsReviewed?: unknown; channel?: unknown }
    const { data: existing, error: fetchError } = await context.supabase.from('conversations').select('*').eq('id', id).eq('user_id', context.user.id).single()
    if (fetchError || !existing) return apiError(ApiErrorCode.UPDATE_CONVERSATION_FAILED, 404)

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    let event: 'approved' | 'edited' | 'sent' | null = null

    if (body.action === 'edit') {
      if (typeof body.aiReply !== 'string' || !body.aiReply.trim()) return NextResponse.json({ error: 'Reply text is required.' }, { status: 400 })
      const editedReply = body.aiReply.trim().slice(0, 6000)
      const sources = Array.isArray(existing.reply_sources) ? existing.reply_sources as Array<Record<string, unknown>> : []
      const products = sources.filter((source) => source.type === 'product')
      const offers = sources.filter((source) => source.type === 'offer')
      const ownerContext = sources.find((source) => source.name === 'Owner-provided context')?.content
      const warnings = findUncitedClaims(editedReply, products, offers, typeof ownerContext === 'string' ? ownerContext : '')
      if (String(existing.reply_tone).toLowerCase() === 'persuasive' && !isPersuasiveClaimAllowed(editedReply, offers)) warnings.uncitedOffer = true
      const hasWarnings = Object.values(warnings).some(Boolean)
      const needsReview = hasWarnings || String(existing.reply_language || '').startsWith('darija')
      updates.ai_reply = editedReply
      updates.reply_warnings = warnings
      updates.reply_status = needsReview ? 'needs_review' : 'generated'
      updates.approved_at = null
      updates.approved_by = null
      updates.sent_at = null
      updates.sent_by = null
      updates.claims_confirmed = !hasWarnings
      event = 'edited'
    } else if (body.action === 'approve') {
      if (existing.reply_status === 'sent') return NextResponse.json({ error: 'Sent replies cannot be re-approved.' }, { status: 409 })
      const unresolvedWarnings = Object.values((existing.reply_warnings || {}) as Record<string, boolean>).some(Boolean) && existing.claims_confirmed !== true
      if (unresolvedWarnings && body.claimsReviewed !== true) return NextResponse.json({ error: 'Review or confirm unsupported claims before approving.' }, { status: 400 })
      updates.reply_status = 'approved'
      updates.approved_at = new Date().toISOString()
      updates.approved_by = context.user.id
      updates.claims_confirmed = true
      event = 'approved'
    } else if (body.action === 'mark-sent') {
      if (existing.reply_status !== 'approved') return NextResponse.json({ error: 'Approve this reply before marking it as sent.' }, { status: 409 })
      const requestedChannel = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : ''
      const channelAliases: Record<string, string> = { whatsapp: 'whatsapp', 'whatsapp web': 'whatsapp', instagram: 'instagram', facebook: 'facebook', email: 'email' }
      const channel = channelAliases[requestedChannel] ?? null
      if (!channel) return NextResponse.json({ error: 'Choose a supported channel.' }, { status: 400 })
      updates.channel = channel
      updates.reply_status = 'sent'
      updates.sent_at = new Date().toISOString()
      updates.sent_by = context.user.id
      event = 'sent'
    } else return NextResponse.json({ error: 'Unsupported reply action.' }, { status: 400 })

    const { data: conversation, error } = await context.supabase.from('conversations').update(updates).eq('id', id).eq('user_id', context.user.id).select('*').single()
    if (error) throw error
    await audit(context.supabase, context.user.id, id, event, { channel: body.channel || null })
    return NextResponse.json({ conversation })
  } catch {
    return apiError(ApiErrorCode.UPDATE_CONVERSATION_FAILED, 500)
  }
}
