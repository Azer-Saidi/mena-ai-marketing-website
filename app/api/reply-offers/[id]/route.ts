import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  const { id } = await params
  try {
    const body = await request.json()
    if (body.approved !== true) return NextResponse.json({ error: 'An owner must explicitly approve an offer.' }, { status: 400 })
    const { data: offer, error } = await supabase.from('approved_offers').update({ is_approved: true, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', user.id).select('id, name, discount, start_date, end_date, is_approved, updated_at').single()
    if (error) return NextResponse.json({ error: 'Could not approve this offer.' }, { status: 404 })
    return NextResponse.json({ offer })
  } catch {
    return NextResponse.json({ error: 'Could not approve this offer.' }, { status: 500 })
  }
}
