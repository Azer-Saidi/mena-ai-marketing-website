import { NextResponse } from 'next/server'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { checkSourceFreshness, type SourceReference } from '@/lib/ai/source-freshness'

type CalendarPatchBody = {
  title?: string
  content?: string
  platform?: 'instagram' | 'facebook' | 'whatsapp_status'
  scheduledFor?: string | null
  status?: 'draft' | 'scheduled' | 'published' | 'failed' | 'approved' | 'handed_off'
  markedPosted?: boolean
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
    const parsedBody: unknown = await request.json().catch(() => null)
    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    const body = parsedBody as CalendarPatchBody
    const validPlatforms = ['instagram', 'facebook', 'whatsapp_status']
    const validStatuses = ['draft', 'scheduled', 'published', 'failed', 'approved', 'handed_off']
    if (
      (body.title !== undefined && typeof body.title !== 'string') ||
      (body.content !== undefined && typeof body.content !== 'string') ||
      (body.platform !== undefined && !validPlatforms.includes(body.platform)) ||
      (body.status !== undefined && !validStatuses.includes(body.status)) ||
      (body.scheduledFor !== undefined && body.scheduledFor !== null && typeof body.scheduledFor !== 'string') ||
      (body.markedPosted !== undefined && typeof body.markedPosted !== 'boolean')
    ) {
      return apiError(ApiErrorCode.INVALID_JSON, 400)
    }
    if (
      typeof body.scheduledFor === 'string' &&
      (!body.scheduledFor.trim() || !Number.isFinite(new Date(body.scheduledFor).getTime()) || new Date(body.scheduledFor).getTime() < Date.now())
    ) {
      return NextResponse.json({ error: 'Posts cannot be scheduled or moved to a past date.' }, { status: 400 })
    }
    const updatePayload: Record<string, unknown> = {}
    if (body.status === 'approved' || body.status === 'handed_off' || body.status === 'published' || body.markedPosted === true) {
      const { data: post, error: sourceSnapshotError } = await supabase
        .from('posts')
        .select('source_snapshot')
        .eq('id', id)
        .eq('user_id', user.id)
        .maybeSingle()
      if (sourceSnapshotError) {
        const missingColumn = sourceSnapshotError.code === '42703' || sourceSnapshotError.code === 'PGRST204'
        return NextResponse.json(
          { error: missingColumn ? 'Apply supabase/migrations/20261124_add_post_source_snapshot.sql before approving generated posts.' : 'Could not verify this post’s business sources.' },
          { status: 503 },
        )
      }
      if (!post) return apiError(ApiErrorCode.UPDATE_CALENDAR_FAILED, 404)
      const sources = Array.isArray(post.source_snapshot) ? post.source_snapshot as SourceReference[] : []
      const freshness = await checkSourceFreshness(supabase, user.id, sources)
      if (freshness.error) return NextResponse.json({ error: 'Could not verify this post’s business sources. Apply supabase/migrations/20261124_add_offer_revision_tracking.sql and retry.' }, { status: 503 })
      if (freshness.stale.length) return NextResponse.json({ error: 'A product, offer, profile, or campaign changed after this post was drafted. Review or regenerate it before approval.' }, { status: 409 })
      updatePayload.source_snapshot = freshness.sources
    }
    if (body.title !== undefined) updatePayload.topic = body.title.trim()
    if (body.content !== undefined) updatePayload.generated_text = body.content.trim()
    if (body.platform !== undefined) updatePayload.platform = body.platform
    if (body.scheduledFor !== undefined) updatePayload.scheduled_for = body.scheduledFor
    if (body.status !== undefined) updatePayload.status = body.status
    if (body.markedPosted) {
      updatePayload.status = 'published'
      updatePayload.posted_at = new Date().toISOString()
      updatePayload.posted_by = user.id
    }
    updatePayload.updated_at = new Date().toISOString()

    const { data: item, error } = await supabase
      .from('posts')
      .update(updatePayload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id, topic, generated_text, platform, scheduled_for, status, posted_at, posted_by, created_at, updated_at')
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
        posted_at: item.posted_at,
        posted_by: item.posted_by,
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
