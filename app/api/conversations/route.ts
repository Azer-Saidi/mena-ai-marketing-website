import { NextResponse } from 'next/server'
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
  if (!isSupabaseConfigured) {
    return NextResponse.json({
      conversations: mockConversations,
      warning: 'Supabase is not configured. Displaying demo logs.',
      isDemo: true,
    })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'You must sign in first.' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')?.trim()
  const channel = searchParams.get('channel')?.trim()

  try {
    let selectQuery = supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (channel && channel !== 'all') {
      selectQuery = selectQuery.eq('channel', channel)
    }

    const { data: conversations, error } = await selectQuery

    if (error) {
      // Fallback to mock data if the table doesn't exist
      if (error.code === 'PGRST205') {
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
          warning: 'Database tables missing. Run supabase/schema.sql in Supabase. Displaying demo logs.',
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
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch conversations.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json(
      { error: 'Supabase is not configured yet.' },
      { status: 503 },
    )
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'You must sign in first.' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { customerName, customerMessage, aiReply, channel, tags } = body

    if (!customerMessage) {
      return NextResponse.json({ error: 'Customer message is required.' }, { status: 400 })
    }

    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        customer_name: customerName || 'Valued Customer',
        customer_message: customerMessage,
        ai_reply: aiReply || '',
        channel: channel || 'manual',
        tags: tags || [],
      })
      .select('*')
      .single()

    if (error) {
      if (error.code === 'PGRST205') {
        // Mock save success response
        return NextResponse.json({
          conversation: {
            id: `mock-${Math.random().toString(36).substr(2, 9)}`,
            user_id: user.id,
            customer_name: customerName || 'Valued Customer',
            customer_message: customerMessage,
            ai_reply: aiReply || '',
            channel: channel || 'manual',
            tags: tags || [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          warning: 'Database tables missing. Saved in demo session memory only.',
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({ conversation })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save conversation.' },
      { status: 500 },
    )
  }
}
