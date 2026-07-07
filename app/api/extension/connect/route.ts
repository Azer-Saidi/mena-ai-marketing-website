import { NextResponse } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  if (!isSupabaseConfigured) {
    return NextResponse.json({
      ok: true,
      isDemo: true,
      warning: 'Supabase is not configured. Extension connect ping is running in demo mode.',
    })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json(
      { ok: false, error: 'You must sign in first.' },
      { status: 401 },
    )
  }

  const now = new Date().toISOString()
  const { error } = await supabase
    .from('profiles')
    .update({ extension_connected_at: now, updated_at: now })
    .eq('id', user.id)

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true, extension_connected_at: now })
}
