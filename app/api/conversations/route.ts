import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { expiredOfferWarning } from '@/lib/inbox/rules.mjs'

const mockConversations: Array<{ id: string; customer_name: string; customer_handle?: string | null; source?: string; customer_message: string; ai_reply: string; channel: string; tags: string[]; created_at: string }> = [
  {
    id: 'mock-1',
    customer_name: 'Amina Mansour',
    customer_handle: null,
    source: 'test',
    customer_message: 'السلام عليكم، هل الكيكة متوفرة اليوم؟ وكم السعر؟',
    ai_reply: 'وعليكم السلام يا فندم! نعم، كيكة الشوكولاتة متوفرة اليوم بسعر 250 جنيه. للتوصيل السريع يرجى إرسال العنوان ورقم الهاتف.',
    channel: 'whatsapp',
    tags: ['order', 'cake'],
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
  },
  {
    id: 'mock-2',
    customer_name: 'Tariq Khalid',
    customer_handle: null,
    source: 'test',
    customer_message: 'Hello, do you offer shipping to Riyadh?',
    ai_reply: 'Hello Tariq! Yes, we ship to Riyadh via Aramex (takes 3-4 business days). Shipping fee is 35 SAR.',
    channel: 'instagram',
    tags: ['shipping', 'riyadh'],
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(), // 18 hours ago
  },
  {
    id: 'mock-3',
    customer_name: 'Youssef Slimane',
    customer_handle: null,
    source: 'test',
    customer_message: 'Bonjour, est-ce que vous êtes ouverts le dimanche?',
    ai_reply: 'Bonjour Youssef! Oui, nous sommes ouverts le dimanche de 10h à 22h. Au plaisir de vous recevoir!',
    channel: 'manual',
    tags: ['hours'],
    created_at: new Date(Date.now() - 3600000 * 30).toISOString(), // 30 hours ago
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const replyBotMode = searchParams.get('mode') === 'reply-bot'
  const showTestData = searchParams.get('showTest') === 'true'
  if (!isSupabaseConfigured) {
    if (replyBotMode) return NextResponse.json({ conversations: [], isDemo: false })
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    return NextResponse.json({
      conversations: showTestData ? mockConversations : [],
      testCount: mockConversations.length,
      availableChannels: [...new Set(mockConversations.map((conversation) => conversation.channel))],
      ...apiWarningFields(ApiWarningCode.DEMO_CONVERSATIONS),
      isDemo: true,
    })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  const query = searchParams.get('q')?.trim()
  const channel = searchParams.get('channel')?.trim()

  try {
    const { data: profile, error: profileError } = await supabase.from('business_profiles').select('customer_message_retention_days').eq('user_id', user.id).maybeSingle()
    if (profileError) {
      console.error('[Inbox] customer retention setting lookup failed:', profileError.code)
      return NextResponse.json({ error: 'Could not verify the customer message retention setting. Please retry.' }, { status: 503 })
    }
    const retentionDays = Math.min(365, Math.max(1, Number(profile?.customer_message_retention_days ?? 30)))
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString()
    const { error: retentionError } = await supabase.from('conversations').delete().eq('user_id', user.id).lt('created_at', cutoff)
    if (retentionError) {
      console.error('[Inbox] expired customer messages could not be removed:', retentionError.code)
      return NextResponse.json({ error: 'Could not enforce customer message retention. Please retry.' }, { status: 503 })
    }
    const channelsQuery = supabase.from('conversations').select('channel, source').eq('user_id', user.id)
    const { data: channelRows } = await channelsQuery
    const availableChannels = [...new Set((channelRows || []).filter((row) => showTestData || row.source !== 'test').map((row) => row.channel).filter(Boolean))]
    const testCount = (channelRows || []).filter((row) => row.source === 'test').length
    let selectQuery = supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (!showTestData || replyBotMode) selectQuery = selectQuery.neq('source', 'test')
    if (replyBotMode) selectQuery = selectQuery.contains('tags', ['reply_bot']).limit(10)

    if (channel && channel !== 'all') {
      selectQuery = selectQuery.eq('channel', channel)
    }

    const { data: conversations, error } = await selectQuery

    if (error) {
      if (error.code === '42703' || error.code === 'PGRST204') {
        return NextResponse.json({ error: 'Client Inbox workflow fields are not configured yet. Apply supabase/migrations/20261122_z_client_inbox_workflow.sql in Supabase, then retry.' }, { status: 503 })
      }
      // Fallback to mock data if the table doesn't exist
      if (error.code === 'PGRST205') {
        if (replyBotMode) return NextResponse.json({ conversations: [], isDemo: false })
        if (!isDevMockDataAllowed()) {
          return apiError(ApiErrorCode.FETCH_CONVERSATIONS_FAILED, 503)
        }
        let filtered = [...mockConversations]
        if (channel && channel !== 'all') {
          filtered = filtered.filter((c) => c.channel === channel)
        }
        if (query) {
          const lowerQuery = query.toLowerCase()
          filtered = filtered.filter(
            (c) =>
              c.customer_name?.toLowerCase().includes(lowerQuery) ||
              c.customer_handle?.toLowerCase().includes(lowerQuery) ||
              c.customer_message?.toLowerCase().includes(lowerQuery) ||
              c.ai_reply?.toLowerCase().includes(lowerQuery),
          )
        }
        return NextResponse.json({
          conversations: filtered,
          ...apiWarningFields(
            ApiWarningCode.DB_TABLES_MISSING_CONVERSATIONS,
            undefined,
            'Database tables missing. Run supabase/schema.sql in Supabase. Displaying demo logs.',
          ),
          isDemo: true,
        })
      }
      throw error
    }

    const conversationIds = (conversations || []).map((conversation) => conversation.id).filter(Boolean)
    let claimsByConversation = new Map<string, Array<Record<string, unknown>>>()
    if (conversationIds.length > 0) {
      const { data: claims, error: claimsError } = await supabase.from('draft_claims').select('*').eq('user_id', user.id).in('conversation_id', conversationIds)
      if (claimsError) return NextResponse.json({ error: 'Could not load reply claims. Apply supabase/migrations/20261129_add_reply_draft_claims.sql, then retry.' }, { status: 503 })
      claimsByConversation = new Map<string, Array<Record<string, unknown>>>()
      for (const claim of claims || []) {
        const rows = claimsByConversation.get(claim.conversation_id) || []
        rows.push(claim)
        claimsByConversation.set(claim.conversation_id, rows)
      }
    }

    let filtered = (conversations || []).map((conversation) => ({
      ...conversation,
      draft_claims: claimsByConversation.get(conversation.id) || [],
    }))
    const { data: expiredOffers } = await supabase.from('approved_offers').select('name, discount, end_date').eq('user_id', user.id).eq('is_approved', true).lt('end_date', new Date().toISOString()).limit(100)
    filtered = filtered.map((conversation) => {
      const expired = expiredOfferWarning(conversation.customer_message || '', conversation.ai_reply || '', expiredOffers || [])
      return { ...conversation, expired_offer: expired, expired_offer_warning: expired ? `This conversation mentions expired offer “${expired.name}” (expired ${expired.end_date}). Verify before replying.` : null }
    })
    if (query) {
      const lowerQuery = query.toLowerCase()
      filtered = filtered.filter(
        (c) =>
          c.customer_name?.toLowerCase().includes(lowerQuery) ||
          c.customer_handle?.toLowerCase().includes(lowerQuery) ||
          c.customer_message?.toLowerCase().includes(lowerQuery) ||
          c.ai_reply?.toLowerCase().includes(lowerQuery),
      )
    }

    return NextResponse.json({ conversations: filtered, retentionDays, availableChannels, testCount })
  } catch {
    return apiError(ApiErrorCode.FETCH_CONVERSATIONS_FAILED, 500)
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503, undefined, 'Supabase is not configured yet.')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  try {
    const body: unknown = await request.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    const { customerName, customerHandle, customerMessage, aiReply, channel, source, tags, tone, language, sources, privacyMode, claimsConfirmed, needsReview } = body as Record<string, unknown>

    if (typeof customerMessage !== 'string' || !customerMessage.trim()) {
      return apiError(ApiErrorCode.CUSTOMER_MESSAGE_REQUIRED, 400)
    }
    if (
      (customerName !== undefined && typeof customerName !== 'string') ||
      (customerHandle !== undefined && typeof customerHandle !== 'string') ||
      (aiReply !== undefined && typeof aiReply !== 'string') ||
      (channel !== undefined && typeof channel !== 'string') ||
      (source !== undefined && !['manual', 'test'].includes(String(source))) ||
      (tags !== undefined && (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string'))) ||
      (tone !== undefined && typeof tone !== 'string') ||
      (language !== undefined && typeof language !== 'string') ||
      (sources !== undefined && !Array.isArray(sources)) ||
      (privacyMode !== undefined && typeof privacyMode !== 'boolean') ||
      (claimsConfirmed !== undefined && typeof claimsConfirmed !== 'boolean') ||
      (needsReview !== undefined && typeof needsReview !== 'boolean')
    ) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }

    const message = customerMessage.trim().slice(0, 2000)
    const privacy = privacyMode === true
    const validChannel = typeof channel === 'string' && ['whatsapp', 'instagram', 'facebook', 'messenger', 'email', 'manual'].includes(channel) ? channel : 'manual'
    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        customer_name: privacy ? 'Customer' : String(customerName ?? '').slice(0, 160),
        customer_handle: privacy ? null : (typeof customerHandle === 'string' ? customerHandle.trim().slice(0, 160) || null : null),
        source: source === 'test' ? 'test' : 'manual',
        customer_message: privacy ? '' : message,
        customer_message_hash: createHash('sha256').update(message).digest('hex'),
        privacy_mode: privacy,
        ai_reply: (aiReply || '').slice(0, 6000),
        channel: validChannel,
        tags: Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 30) : [],
        reply_status: claimsConfirmed === true && needsReview !== true ? 'generated' : 'needs_review',
        reply_tone: (tone || '').slice(0, 40),
        reply_language: (language || '').slice(0, 40),
        reply_sources: Array.isArray(sources) ? sources.slice(0, 30) : [],
        claims_confirmed: claimsConfirmed === true,
      })
      .select('*')
      .single()

    if (error) {
      if (error.code === 'PGRST205') {
        if (!isDevMockDataAllowed()) {
          return apiError(ApiErrorCode.SAVE_CONVERSATION_FAILED, 503)
        }
        // Mock save success response (dev only)
        return NextResponse.json({
          conversation: {
            id: `mock-${Math.random().toString(36).substr(2, 9)}`,
            user_id: user.id,
            customer_name: privacy ? 'Customer' : String(customerName ?? ''),
            customer_handle: privacy ? null : customerHandle || null,
            source: source === 'test' ? 'test' : 'manual',
            ai_reply: aiReply || '',
            channel: channel || 'manual',
            tags: tags || [],
            reply_status: claimsConfirmed === true && needsReview !== true ? 'generated' : 'needs_review',
            reply_tone: tone || '',
            reply_language: language || '',
            reply_sources: Array.isArray(sources) ? sources : [],
            privacy_mode: privacy,
            customer_message: privacy ? '' : message,
            customer_message_hash: createHash('sha256').update(message).digest('hex'),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          ...apiWarningFields(
            ApiWarningCode.DEMO_CONVERSATION_SAVE,
            undefined,
            'Database tables missing. Saved in demo session memory only.',
          ),
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({ conversation })
  } catch {
    return apiError(ApiErrorCode.SAVE_CONVERSATION_FAILED, 500)
  }
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  if (new URL(request.url).searchParams.get('source') !== 'test') return apiError(ApiErrorCode.INVALID_JSON, 400)
  const body: unknown = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || (body as { confirm?: unknown }).confirm !== true) return apiError(ApiErrorCode.INVALID_JSON, 400)

  try {
    const { data: testRows, error: selectError } = await supabase.from('conversations').select('id').eq('user_id', user.id).eq('source', 'test')
    if (selectError) throw selectError
    if (!testRows?.length) return NextResponse.json({ deleted: 0 })
    const { error: auditError } = await supabase.from('reply_audit_events').insert({
      user_id: user.id,
      conversation_id: null,
      event_type: 'bulk_deleted_test_data',
      actor_id: user.id,
      metadata: { count: testRows.length },
    })
    if (auditError) throw auditError
    const { error: deleteError } = await supabase.from('conversations').delete().eq('user_id', user.id).eq('source', 'test')
    if (deleteError) throw deleteError
    return NextResponse.json({ deleted: testRows.length })
  } catch {
    return apiError(ApiErrorCode.DELETE_CONVERSATION_FAILED, 500)
  }
}
