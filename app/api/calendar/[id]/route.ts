import { NextResponse } from 'next/server'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)

  const { id } = await params
  const { data: post, error } = await supabase
    .from('posts')
    .select('image_data')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (error || !post?.image_data) return new NextResponse(null, { status: 404 })

  const match = post.image_data.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/)
  if (!match) return new NextResponse(null, { status: 404 })

  return new NextResponse(Buffer.from(match[2], 'base64'), {
    headers: {
      'Content-Type': match[1],
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

type CalendarPatchBody = {
  title?: string
  content?: string
  platform?: 'instagram' | 'facebook' | 'whatsapp_status'
  scheduledFor?: string | null
  status?: 'draft' | 'scheduled' | 'published' | 'failed'
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) {
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    const body = await request.json().catch(() => ({}))
    const { id } = await params
    return NextResponse.json({
      item: {
        id,
        title: body.title || 'Updated post',
        content: body.content || '',
        platform: body.platform || 'instagram',
        scheduled_for: body.scheduledFor || new Date().toISOString(),
        status: body.status || 'scheduled',
        updated_at: new Date().toISOString(),
      },
      ...apiWarningFields(ApiWarningCode.DEMO_CALENDAR_UPDATE),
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

  const { id } = await params

  try {
    const body = (await request.json()) as CalendarPatchBody
    const updatePayload: Record<string, string | null> = {}
    if (body.title !== undefined) updatePayload.topic = body.title.trim()
    if (body.content !== undefined) updatePayload.generated_text = body.content.trim()
    if (body.platform !== undefined) updatePayload.platform = body.platform
    if (body.scheduledFor !== undefined) updatePayload.scheduled_for = body.scheduledFor
    if (body.status !== undefined) updatePayload.status = body.status
    updatePayload.updated_at = new Date().toISOString()

    const { data: item, error } = await supabase
      .from('posts')
      .update(updatePayload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id, topic, generated_text, platform, scheduled_for, status, created_at, updated_at')
      .single()

    if (error) {
      if (id.startsWith('mock-') && isDevMockDataAllowed()) {
        return NextResponse.json({
          item: {
            id,
            title: body.title || 'Updated post',
            content: body.content || '',
            platform: body.platform || 'instagram',
            scheduled_for: body.scheduledFor || null,
            status: body.status || 'draft',
            updated_at: new Date().toISOString(),
          },
          isDemo: true,
        })
      }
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
    return apiError(ApiErrorCode.UPDATE_CALENDAR_FAILED, 500)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) {
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    const { id } = await params
    return NextResponse.json({ success: true, isDemo: true })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  }

  const { id } = await params

  try {
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      if ((error.code === 'PGRST205' || id.startsWith('mock-')) && isDevMockDataAllowed()) {
        return NextResponse.json({ success: true, isDemo: true })
      }
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return apiError(ApiErrorCode.DELETE_CALENDAR_FAILED, 500)
  }
}
