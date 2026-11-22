import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const mockConversations = [
  {
    id: 'mock-1',
    customer_name: 'Amina Mansour',
    customer_message: 'السلام عليكم، هل الكيكة متوفرة اليوم؟ وكم السعر؟',
    ai_reply: 'وعليكم السلام يا فندم! نعم، كيكة الشوكولاتة متوفرة اليوم بسعر 250 جنيه. للتوصيل السريع يرجى إرسال العنوان ورقم الهاتف.',
    channel: 'whatsapp',
    tags: ['order', 'cake'],
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
  },
  {
    id: 'mock-2',
    customer_name: 'Tariq Khalid',
    customer_message: 'Hello, do you offer shipping to Riyadh?',
    ai_reply: 'Hello Tariq! Yes, we ship to Riyadh via Aramex (takes 3-4 business days). Shipping fee is 35 SAR.',
    channel: 'instagram',
    tags: ['shipping', 'riyadh'],
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(), // 18 hours ago
  },
  {
    id: 'mock-3',
    customer_name: 'Youssef Slimane',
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
  if (!isSupabaseConfigured) {
    if (replyBotMode) return NextResponse.json({ conversations: [], isDemo: false })
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    return NextResponse.json({
      conversations: mockConversations,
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
    let selectQuery = supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (replyBotMode) selectQuery = selectQuery.contains('tags', ['reply_bot']).limit(10)

    if (channel && channel !== 'all') {
      selectQuery = selectQuery.eq('channel', channel)
    }

    const { data: conversations, error } = await selectQuery

    if (error) {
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

    let filtered = conversations || []
    if (query) {
      const lowerQuery = query.toLowerCase()
      filtered = filtered.filter(
        (c) =>
          c.customer_name?.toLowerCase().includes(lowerQuery) ||
          c.customer_message?.toLowerCase().includes(lowerQuery) ||
          c.ai_reply?.toLowerCase().includes(lowerQuery),
      )
    }

    return NextResponse.json({ conversations: filtered })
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
    const { customerName, customerMessage, aiReply, channel, tags, tone, language, sources, privacyMode, claimsConfirmed, needsReview } = body as Record<string, unknown>

    if (typeof customerMessage !== 'string' || !customerMessage.trim()) {
      return apiError(ApiErrorCode.CUSTOMER_MESSAGE_REQUIRED, 400)
    }
    if (
      (customerName !== undefined && typeof customerName !== 'string') ||
      (aiReply !== undefined && typeof aiReply !== 'string') ||
      (channel !== undefined && typeof channel !== 'string') ||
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
    const validChannel = typeof channel === 'string' && ['whatsapp', 'instagram', 'facebook', 'email', 'manual'].includes(channel) ? channel : 'manual'
    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        customer_name: privacy ? 'Customer' : (customerName || 'Customer').slice(0, 160),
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
            customer_name: privacy ? 'Customer' : customerName || 'Unknown customer',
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
