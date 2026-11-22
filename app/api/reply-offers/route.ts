import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export async function GET() {
  if (!isSupabaseConfigured) return NextResponse.json({ offers: [] })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  const { data, error } = await supabase.from('approved_offers').select('id, name, discount, start_date, end_date, is_approved').eq('user_id', user.id).order('end_date', { ascending: true }).limit(50)
  if (error) return NextResponse.json({ error: 'Could not load approved offers.' }, { status: 500 })
  return NextResponse.json({ offers: data || [] })
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured) return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return apiError(ApiErrorCode.AUTH_REQUIRED, 401)
  try {
    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const discount = typeof body.discount === 'string' ? body.discount.trim().slice(0, 120) : ''
    const start = new Date(body.startDate)
    const end = new Date(body.endDate)
    if (!name || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end.getTime() < start.getTime()) {
      return NextResponse.json({ error: 'Enter an offer name and valid start and end dates.' }, { status: 400 })
    }
    const { data: offer, error } = await supabase.from('approved_offers').insert({ user_id: user.id, name, discount: discount || null, start_date: start.toISOString(), end_date: end.toISOString(), is_approved: false }).select('id, name, discount, start_date, end_date, is_approved').single()
    if (error) throw error
    return NextResponse.json({ offer }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not save the offer.' }, { status: 500 })
  }
}
