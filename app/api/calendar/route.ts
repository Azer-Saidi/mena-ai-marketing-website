import { NextResponse } from 'next/server'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

const mockCalendarItems = [
  {
    id: 'mock-cal-1',
    title: 'Ramadan dessert box promo',
    content: 'Special Ramadan dessert boxes now available! Order before 6 PM for same-day delivery.',
    platform: 'instagram',
    scheduled_for: new Date(Date.now() + 86400000).toISOString(), // tomorrow
    status: 'scheduled',
    created_at: new Date().toISOString(),
  },
  {
    id: 'mock-cal-2',
    title: 'Weekend sale announcement',
    content: 'Big weekend sale! 20% off all items. Valid Friday and Saturday only.',
    platform: 'whatsapp_status',
    scheduled_for: new Date(Date.now() + 172800000).toISOString(), // day after tomorrow
    status: 'scheduled',
    created_at: new Date().toISOString(),
  },
  {
    id: 'mock-cal-3',
    title: 'New product launch',
    content: 'Introducing our new summer collection! Check it out now.',
    platform: 'facebook',
    scheduled_for: new Date(Date.now() - 86400000).toISOString(), // yesterday
    status: 'failed',
    created_at: new Date().toISOString(),
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const mode = searchParams.get('mode')

  if (!isSupabaseConfigured) {
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    if (mode === 'library') {
      return NextResponse.json({ posts: [], isDemo: true })
    }
    return NextResponse.json({
      items: mockCalendarItems,
      ...apiWarningFields(ApiWarningCode.DEMO_CALENDAR),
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

  const year = searchParams.get('year')
  const month = searchParams.get('month')

  try {
    if (mode === 'library') {
      const { data: posts, error } = await supabase
        .from('posts')
        .select('id, topic, generated_text, image_alt, platform, scheduled_for, status, created_at, updated_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) {
        const imageColumnsMissing = error.code === '42703' || error.code === 'PGRST204' || /image_alt|image_data/i.test(error.message)
        if (!imageColumnsMissing) throw error

        console.warn('[Calendar library] image columns are missing; returning posts without images')
        const { data: legacyPosts, error: legacyError } = await supabase
          .from('posts')
          .select('id, topic, generated_text, platform, scheduled_for, status, created_at, updated_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50)

        if (legacyError) throw legacyError
        return NextResponse.json({
          posts: legacyPosts?.map((post) => ({
            id: post.id,
            title: post.topic || 'Untitled post',
            content: post.generated_text || '',
            has_image: false,
            image_alt: post.topic || 'Saved post image',
            platform: post.platform,
            scheduled_for: post.scheduled_for,
            status: post.status,
            created_at: post.created_at,
            updated_at: post.updated_at,
          })) ?? [],
          warning: 'Your posts loaded, but image attachments need a database update. Run supabase/migrations/20261122_attach_visuals_to_posts.sql in your Supabase SQL Editor to save and show Visual Studio images.',
        })
      }
      return NextResponse.json({
        posts:
          posts?.map((post) => ({
            id: post.id,
            title: post.topic || 'Untitled post',
            content: post.generated_text || '',
            has_image: Boolean(post.image_alt),
            image_alt: post.image_alt || post.topic || 'Saved post image',
            platform: post.platform,
            scheduled_for: post.scheduled_for,
            status: post.status,
            created_at: post.created_at,
            updated_at: post.updated_at,
          })) ?? [],
      })
    }

    if (mode === 'drafts') {
      const { data: drafts, error } = await supabase
        .from('posts')
        .select('id, topic, generated_text, platform, status, created_at')
        .eq('user_id', user.id)
        .eq('status', 'draft')
        .order('created_at', { ascending: false })
        .limit(30)

      if (error) throw error
      return NextResponse.json({
        drafts:
          drafts?.map((draft) => ({
            id: draft.id,
            title: draft.topic || 'Untitled post',
            content: draft.generated_text || '',
            platform: draft.platform,
            status: draft.status,
            created_at: draft.created_at,
          })) ?? [],
      })
    }

    let query = supabase
      .from('posts')
      .select('id, topic, generated_text, platform, scheduled_for, status, created_at')
      .eq('user_id', user.id)
      .not('scheduled_for', 'is', null)
      .order('scheduled_for', { ascending: true })

    const rangeStart = searchParams.get('from')
    const rangeEnd = searchParams.get('to')
    if (rangeStart && rangeEnd) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rangeStart) || !/^\d{4}-\d{2}-\d{2}$/.test(rangeEnd) || rangeEnd <= rangeStart) {
        return apiError(ApiErrorCode.FETCH_CALENDAR_FAILED, 400)
      }
      const startDate = new Date(`${rangeStart}T00:00:00.000Z`)
      const endDate = new Date(`${rangeEnd}T00:00:00.000Z`)
      startDate.setUTCDate(startDate.getUTCDate() - 1)
      endDate.setUTCDate(endDate.getUTCDate() + 1)
      query = query.gte('scheduled_for', startDate.toISOString()).lt('scheduled_for', endDate.toISOString())
    } else if (year && month) {
      const yearNum = Number(year)
      const monthNum = Number(month)
      const offsetParam = Number(searchParams.get('timezoneOffset'))
      const timezoneOffset = Number.isInteger(offsetParam) && Math.abs(offsetParam) <= 840 ? offsetParam : 0

      if (!Number.isInteger(yearNum) || yearNum < 1 || !Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
        return apiError(ApiErrorCode.FETCH_CALENDAR_FAILED, 400)
      }

      // Convert the viewer's local month boundaries to UTC for the timestamptz query.
      const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1) + timezoneOffset * 60_000).toISOString()
      const endDate = new Date(Date.UTC(yearNum, monthNum, 1) + timezoneOffset * 60_000).toISOString()
      query = query.gte('scheduled_for', startDate).lt('scheduled_for', endDate)
    }

    const { data: items, error } = await query

    if (error) {
      if (error.code === 'PGRST205') {
        if (!isDevMockDataAllowed()) {
          return apiError(ApiErrorCode.FETCH_CALENDAR_FAILED, 503)
        }
        return NextResponse.json({
          items: mockCalendarItems,
          ...apiWarningFields(
            ApiWarningCode.DB_TABLES_MISSING_CALENDAR,
            undefined,
            'Database tables missing. Run supabase/schema.sql in Supabase. Displaying demo items.',
          ),
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({
      items:
        items?.map((item) => ({
          id: item.id,
          title: item.topic || 'Untitled post',
          content: item.generated_text || '',
          platform: item.platform,
          scheduled_for: item.scheduled_for,
          status: item.status,
          created_at: item.created_at,
        })) ?? [],
    })
  } catch (error) {
    return apiError(ApiErrorCode.FETCH_CALENDAR_FAILED, 500)
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }

    const body = await request.json().catch(() => ({}))
    return NextResponse.json({
      item: {
        id: `mock-cal-${Math.random().toString(36).substr(2, 9)}`,
        user_id: 'demo-user',
        title: body.title || 'Untitled post',
        content: body.content || '',
        platform: body.platform || 'instagram',
        scheduled_for: body.scheduledFor || new Date().toISOString(),
        status: body.status || 'scheduled',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      ...apiWarningFields(ApiWarningCode.DEMO_CALENDAR_SAVE),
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

  try {
    const body: unknown = await request.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    const { postId, scheduledFor } = body as { postId?: unknown; scheduledFor?: unknown }

    if (typeof postId !== 'string' || !postId.trim() || typeof scheduledFor !== 'string' || !scheduledFor.trim()) {
      return apiError(ApiErrorCode.POST_ID_SCHEDULE_REQUIRED, 400)
    }
    const scheduledTime = new Date(scheduledFor)
    if (!Number.isFinite(scheduledTime.getTime()) || scheduledTime.getTime() < Date.now()) {
      return NextResponse.json({ error: 'Choose a valid future date and time.' }, { status: 400 })
    }

    const { data: item, error } = await supabase
      .from('posts')
      .update({
        scheduled_for: scheduledTime.toISOString(),
        status: 'scheduled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', postId)
      .eq('user_id', user.id)
      .select('id, topic, generated_text, platform, scheduled_for, status, created_at, updated_at')
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json({
      item: {
        id: item.id,
        title: item.topic || 'Untitled post',
        content: item.generated_text || '',
        platform: item.platform,
        scheduled_for: item.scheduled_for,
        status: item.status,
        created_at: item.created_at,
        updated_at: item.updated_at,
      },
    })
  } catch (error) {
    return apiError(ApiErrorCode.SAVE_CALENDAR_FAILED, 500)
  }
}
