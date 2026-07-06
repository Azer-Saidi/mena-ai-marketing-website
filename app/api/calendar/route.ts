import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const mockCalendarItems = [
  {
    id: 'mock-cal-1',
    title: 'Ramadan dessert box promo',
    content: 'Special Ramadan dessert boxes now available! Order before 6 PM for same-day delivery.',
    platform: 'instagram',
    scheduled_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
    status: 'scheduled',
    created_at: new Date().toISOString(),
  },
  {
    id: 'mock-cal-2',
    title: 'Weekend sale announcement',
    content: 'Big weekend sale! 20% off all items. Valid Friday and Saturday only.',
    platform: 'whatsapp_status',
    scheduled_date: new Date(Date.now() + 172800000).toISOString().split('T')[0], // day after tomorrow
    status: 'draft',
    created_at: new Date().toISOString(),
  },
  {
    id: 'mock-cal-3',
    title: 'New product launch',
    content: 'Introducing our new summer collection! Check it out now.',
    platform: 'facebook',
    scheduled_date: new Date(Date.now() - 86400000).toISOString().split('T')[0], // yesterday
    status: 'published',
    created_at: new Date().toISOString(),
  },
]

export async function GET(request: Request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({
      items: mockCalendarItems,
      warning: 'Supabase is not configured. Displaying demo calendar items.',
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
  const year = searchParams.get('year')
  const month = searchParams.get('month')

  try {
    let query = supabase
      .from('content_calendar_items')
      .select('*')
      .eq('user_id', user.id)
      .order('scheduled_date', { ascending: true })

    if (year && month) {
      const startDate = `${year}-${month.padStart(2, '0')}-01`
      const endMonth = String(Number(month) + 1).padStart(2, '0')
      const endDate = `${year}-${endMonth}-01`
      query = query.gte('scheduled_date', startDate).lt('scheduled_date', endDate)
    }

    const { data: items, error } = await query

    if (error) {
      if (error.code === 'PGRST205') {
        return NextResponse.json({
          items: mockCalendarItems,
          warning: 'Database tables missing. Run supabase/schema.sql in Supabase. Displaying demo items.',
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({ items: items || [] })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch calendar items.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    const body = await request.json().catch(() => ({}))
    return NextResponse.json({
      item: {
        id: `mock-cal-${Math.random().toString(36).substr(2, 9)}`,
        user_id: 'demo-user',
        title: body.title || 'Untitled',
        content: body.content || '',
        platform: body.platform || 'instagram',
        scheduled_date: body.scheduledDate || new Date().toISOString().split('T')[0],
        status: body.status || 'draft',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      warning: 'Supabase is not configured. Saved in demo session only.',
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

  try {
    const body = await request.json()
    const { title, content, platform, scheduledDate, status } = body

    if (!title) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 })
    }

    const { data: item, error } = await supabase
      .from('content_calendar_items')
      .insert({
        user_id: user.id,
        title: title.trim(),
        content: content?.trim() || '',
        platform: platform || 'instagram',
        scheduled_date: scheduledDate || null,
        status: status || 'draft',
      })
      .select('*')
      .single()

    if (error) {
      if (error.code === 'PGRST205') {
        return NextResponse.json({
          item: {
            id: `mock-cal-${Math.random().toString(36).substr(2, 9)}`,
            user_id: user.id,
            title: title.trim(),
            content: content?.trim() || '',
            platform: platform || 'instagram',
            scheduled_date: scheduledDate || new Date().toISOString().split('T')[0],
            status: status || 'draft',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          warning: 'Database tables missing. Saved in demo session only.',
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({ item })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save calendar item.' },
      { status: 500 },
    )
  }
}
