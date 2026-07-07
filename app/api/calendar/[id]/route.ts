import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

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
      warning: 'Supabase is not configured. Updated in demo session only.',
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
      if (id.startsWith('mock-')) {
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
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update calendar item.' },
      { status: 500 },
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured) {
    const { id } = await params
    return NextResponse.json({ success: true, isDemo: true })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'You must sign in first.' }, { status: 401 })
  }

  const { id } = await params

  try {
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      if (error.code === 'PGRST205' || id.startsWith('mock-')) {
        return NextResponse.json({ success: true, isDemo: true })
      }
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete calendar item.' },
      { status: 500 },
    )
  }
}
