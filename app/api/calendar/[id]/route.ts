import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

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
        title: body.title || 'Updated',
        content: body.content || '',
        platform: body.platform || 'instagram',
        scheduled_date: body.scheduledDate || new Date().toISOString().split('T')[0],
        status: body.status || 'draft',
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
    const body = await request.json()
    const updatePayload: Record<string, any> = {}
    if (body.title !== undefined) updatePayload.title = body.title.trim()
    if (body.content !== undefined) updatePayload.content = body.content.trim()
    if (body.platform !== undefined) updatePayload.platform = body.platform
    if (body.scheduledDate !== undefined) updatePayload.scheduled_date = body.scheduledDate
    if (body.status !== undefined) updatePayload.status = body.status
    updatePayload.updated_at = new Date().toISOString()

    const { data: item, error } = await supabase
      .from('content_calendar_items')
      .update(updatePayload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single()

    if (error) {
      if (error.code === 'PGRST205' || id.startsWith('mock-')) {
        return NextResponse.json({
          item: { id, ...updatePayload, updated_at: new Date().toISOString() },
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({ item })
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
      .from('content_calendar_items')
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
