import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { findUncitedClaims, isPersuasiveClaimAllowed } from '@/lib/reply-bot/rules.mjs'
import { canApproveInboxReply, expiredOfferWarning } from '@/lib/inbox/rules.mjs'
import { checkSourceFreshness, type SourceReference } from '@/lib/ai/source-freshness'
import { hasBlockingDraftClaims, hasUnconfirmedUnsourcedClaims, reconcileDraftClaims } from '@/lib/inbox/claim-freshness.mjs'

type RouteContext = { params: Promise<{ id: string }> }

async function getOwnerContext() {
  if (!isSupabaseConfigured) return { error: apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503) }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: apiError(ApiErrorCode.AUTH_REQUIRED, 401) }
  return { supabase, user }
}

async function audit(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, id: string | null, eventType: 'approved' | 'edited' | 'sent' | 'deleted' | 'claims_confirmed', metadata: Record<string, unknown> = {}) {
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
    const body = parsedBody as { action?: unknown; aiReply?: unknown; claimsReviewed?: unknown; channel?: unknown; customerName?: unknown; customerHandle?: unknown; customerMessage?: unknown; tags?: unknown }
    const { data: existing, error: fetchError } = await context.supabase.from('conversations').select('*').eq('id', id).eq('user_id', context.user.id).single()
    if (fetchError || !existing) return apiError(ApiErrorCode.UPDATE_CONVERSATION_FAILED, 404)

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    let event: 'approved' | 'edited' | 'sent' | null = null
    let invalidateDraftClaims = false

    if (body.action === 'edit-conversation') {
      if ((body.customerName !== undefined && typeof body.customerName !== 'string') || (body.customerHandle !== undefined && typeof body.customerHandle !== 'string') || (body.customerMessage !== undefined && typeof body.customerMessage !== 'string') || (body.aiReply !== undefined && typeof body.aiReply !== 'string') || (body.tags !== undefined && (!Array.isArray(body.tags) || body.tags.some((tag) => typeof tag !== 'string')))) return apiError(ApiErrorCode.INVALID_JSON, 400)
      if (typeof body.customerName === 'string') updates.customer_name = body.customerName.trim().slice(0, 160)
      if (typeof body.customerHandle === 'string') updates.customer_handle = body.customerHandle.trim().slice(0, 160) || null
      if (typeof body.customerMessage === 'string') {
        const message = body.customerMessage.trim().slice(0, 2000)
        updates.customer_message = existing.privacy_mode ? '' : message
        updates.customer_message_hash = createHash('sha256').update(message).digest('hex')
      }
      if (Array.isArray(body.tags)) updates.tags = body.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 30)
      if (typeof body.aiReply === 'string' && body.aiReply.trim() !== String(existing.ai_reply || '').trim()) {
        const editedReply = body.aiReply.trim().slice(0, 6000)
        const sources = Array.isArray(existing.reply_sources) ? existing.reply_sources as Array<Record<string, unknown>> : []
        const products = sources.filter((source) => source.type === 'product')
        const offers = sources.filter((source) => source.type === 'offer')
        const ownerContext = sources.find((source) => source.name === 'Owner-provided context')?.content
        const warnings = findUncitedClaims(editedReply, products, offers, typeof ownerContext === 'string' ? ownerContext : '')
        if (String(existing.reply_tone).toLowerCase() === 'persuasive' && !isPersuasiveClaimAllowed(editedReply, offers)) warnings.uncitedOffer = true
        if (existing.generated_by) {
          warnings.structuredClaimsInvalidated = true
          invalidateDraftClaims = true
        }
        updates.ai_reply = editedReply || null
        updates.reply_warnings = warnings
        updates.reply_status = Object.values(warnings).some(Boolean) ? 'needs_review' : 'generated'
        updates.approved_at = null
        updates.approved_by = null
        updates.sent_at = null
        updates.sent_by = null
        updates.claims_confirmed = false
        updates.claims_confirmed_at = null
        updates.claims_confirmed_by = null
      }
      event = 'edited'
    } else if (body.action === 'claims-confirm') {
      updates.claims_confirmed = true
      updates.claims_confirmed_at = new Date().toISOString()
      updates.claims_confirmed_by = context.user.id
      event = null
    }

    else if (body.action === 'edit') {
      if (typeof body.aiReply !== 'string' || !body.aiReply.trim()) return NextResponse.json({ error: 'Reply text is required.' }, { status: 400 })
      const editedReply = body.aiReply.trim().slice(0, 6000)
      const sources = Array.isArray(existing.reply_sources) ? existing.reply_sources as Array<Record<string, unknown>> : []
      const products = sources.filter((source) => source.type === 'product')
      const offers = sources.filter((source) => source.type === 'offer')
      const ownerContext = sources.find((source) => source.name === 'Owner-provided context')?.content
      const warnings = findUncitedClaims(editedReply, products, offers, typeof ownerContext === 'string' ? ownerContext : '')
      if (String(existing.reply_tone).toLowerCase() === 'persuasive' && !isPersuasiveClaimAllowed(editedReply, offers)) warnings.uncitedOffer = true
      if (existing.generated_by) {
        warnings.structuredClaimsInvalidated = true
        invalidateDraftClaims = true
      }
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
      updates.claims_confirmed_at = null
      updates.claims_confirmed_by = null
      event = 'edited'
    } else if (body.action === 'approve') {
      if (existing.reply_status === 'sent') return NextResponse.json({ error: 'Sent replies cannot be re-approved.' }, { status: 409 })
      if (existing.generated_by) {
        const sources = Array.isArray(existing.reply_sources) ? existing.reply_sources as SourceReference[] : []
        const freshness = await checkSourceFreshness(context.supabase, context.user.id, sources)
        if (freshness.error) return NextResponse.json({ error: 'Could not verify the source records for this reply. Apply supabase/migrations/20261124_add_offer_revision_tracking.sql and retry.' }, { status: 503 })
        const { data: storedClaims, error: claimsError } = await context.supabase.from('draft_claims').select('*').eq('user_id', context.user.id).eq('conversation_id', id)
        if (claimsError) return NextResponse.json({ error: 'Could not verify this reply’s claims. Apply supabase/migrations/20261129_add_reply_draft_claims.sql and retry.' }, { status: 503 })
        const checkedAt = new Date()
        const checkedClaims = reconcileDraftClaims(storedClaims || [], freshness.sources, checkedAt)
        const changedClaims = checkedClaims.filter((claim, index) => claim.claim_status !== storedClaims?.[index]?.claim_status || claim.checked_at !== storedClaims?.[index]?.checked_at)
        for (const claim of changedClaims) {
          const { error } = await context.supabase.from('draft_claims').update({ claim_status: claim.claim_status, checked_at: claim.checked_at }).eq('id', claim.id).eq('user_id', context.user.id)
          if (error) return NextResponse.json({ error: 'Could not save the latest claim check. Try again.' }, { status: 503 })
        }
        if (hasBlockingDraftClaims(checkedClaims) || freshness.stale.length) return NextResponse.json({ error: 'A claim source changed, disappeared, expired, or its stock data is older than 24 hours. Refresh the catalog and generate a fresh reply before approving it.' }, { status: 409 })
        if (hasUnconfirmedUnsourcedClaims(checkedClaims, existing.claims_confirmed === true || body.claimsReviewed === true)) return NextResponse.json({ error: 'Review and confirm the unsupported claims before approving this reply.' }, { status: 400 })
        updates.reply_sources = freshness.sources
      }
      const { data: expiredOffers } = await context.supabase.from('approved_offers').select('name, discount, end_date, is_approved').eq('user_id', context.user.id).eq('is_approved', true).lt('end_date', new Date().toISOString()).limit(100)
      const expired = expiredOfferWarning('', String(existing.ai_reply || ''), expiredOffers || [])
      if (expired) return NextResponse.json({ error: `This reply mentions expired offer “${expired.name}”. Edit the reply to remove it before approving.` }, { status: 400 })
      if (!canApproveInboxReply((existing.reply_warnings || {}) as Record<string, boolean>, existing.claims_confirmed === true || body.claimsReviewed === true, false)) return NextResponse.json({ error: 'Review or confirm unsupported claims before approving.' }, { status: 400 })
      updates.reply_status = 'approved'
      updates.approved_at = new Date().toISOString()
      updates.approved_by = context.user.id
      updates.claims_confirmed = true
      if (body.claimsReviewed === true && existing.claims_confirmed !== true) {
        updates.claims_confirmed_at = new Date().toISOString()
        updates.claims_confirmed_by = context.user.id
        await audit(context.supabase, context.user.id, id, 'claims_confirmed', { source: 'approval_confirmation' })
      }
      event = 'approved'
    } else if (body.action === 'mark-sent') {
      if (existing.reply_status !== 'approved') return NextResponse.json({ error: 'Approve this reply before marking it as sent.' }, { status: 409 })
      const requestedChannel = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : ''
      const channelAliases: Record<string, string> = { whatsapp: 'whatsapp', 'whatsapp web': 'whatsapp', instagram: 'instagram', facebook: 'facebook', messenger: 'messenger', email: 'email', manual: 'manual' }
      const channel = channelAliases[requestedChannel] ?? null
      if (!channel) return NextResponse.json({ error: 'Choose a supported channel.' }, { status: 400 })
      updates.channel_sent_via = channel
      updates.reply_status = 'sent'
      updates.sent_at = new Date().toISOString()
      updates.sent_by = context.user.id
      event = 'sent'
    } else if (body.action !== 'edit-conversation' && body.action !== 'claims-confirm') return NextResponse.json({ error: 'Unsupported reply action.' }, { status: 400 })

    if (invalidateDraftClaims) {
      const { error: claimDeleteError } = await context.supabase.from('draft_claims').delete().eq('user_id', context.user.id).eq('conversation_id', id)
      if (claimDeleteError) return NextResponse.json({ error: 'Could not invalidate the old claim checks for this edited reply. Retry the edit.' }, { status: 503 })
    }
    const { data: conversation, error } = await context.supabase.from('conversations').update(updates).eq('id', id).eq('user_id', context.user.id).select('*').single()
    if (error) throw error
    if (body.action === 'claims-confirm' || (body.action === 'approve' && body.claimsReviewed === true)) {
      const confirmedAt = body.action === 'claims-confirm' ? String(updates.claims_confirmed_at) : new Date().toISOString()
      const { error: claimConfirmError } = await context.supabase.from('draft_claims').update({ confirmed_at: confirmedAt, confirmed_by: context.user.id }).eq('user_id', context.user.id).eq('conversation_id', id).or('claim_status.eq.unsourced,value_check_status.in.(manual_review,pending)')
      if (claimConfirmError) return NextResponse.json({ error: 'The reply was saved, but claim confirmation could not be recorded. Retry the confirmation.' }, { status: 503 })
    }
    if (event) await audit(context.supabase, context.user.id, id, event, { channel: body.channel || null })
    if (body.action === 'claims-confirm') await audit(context.supabase, context.user.id, id, 'claims_confirmed', { confirmed_at: updates.claims_confirmed_at })
    const { data: draftClaims, error: draftClaimsError } = await context.supabase.from('draft_claims').select('*').eq('user_id', context.user.id).eq('conversation_id', id)
    if (draftClaimsError) return NextResponse.json({ error: 'Reply saved, but claim evidence could not be refreshed. Reload the Inbox.' }, { status: 503 })
    return NextResponse.json({ conversation: { ...conversation, draft_claims: draftClaims || [] } })
  } catch {
    return apiError(ApiErrorCode.UPDATE_CONVERSATION_FAILED, 500)
  }
}
