import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  const { id } = await params

  try {
    const { error } = await supabase
      .from('conversations')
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
      { error: error instanceof Error ? error.message : 'Failed to delete conversation.' },
      { status: 500 },
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  const { id } = await params

  try {
    const body = await request.json()
    const { customerName, customerMessage, aiReply, tags } = body

    const updatePayload: Record<string, any> = {}
    if (customerName !== undefined) updatePayload.customer_name = customerName
    if (customerMessage !== undefined) updatePayload.customer_message = customerMessage
    if (aiReply !== undefined) updatePayload.ai_reply = aiReply
    if (tags !== undefined) updatePayload.tags = tags
    updatePayload.updated_at = new Date().toISOString()

    const { data: conversation, error } = await supabase
      .from('conversations')
      .update(updatePayload)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single()

    if (error) {
      if (error.code === 'PGRST205' || id.startsWith('mock-')) {
        return NextResponse.json({
          conversation: {
            id,
            user_id: user.id,
            customer_name: customerName || 'Valued Customer',
            customer_message: customerMessage || '',
            ai_reply: aiReply || '',
            tags: tags || [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          isDemo: true,
        })
      }
      throw error
    }

    return NextResponse.json({ conversation })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update conversation.' },
      { status: 500 },
    )
  }
}
