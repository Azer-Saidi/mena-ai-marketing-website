import { NextResponse } from 'next/server'
import { ApiErrorCode, ApiWarningCode, apiError, apiWarningFields } from '@/lib/api-errors'
import { isDevMockDataAllowed } from '@/lib/ai-config'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  if (!isSupabaseConfigured) {
    if (!isDevMockDataAllowed()) {
      return apiError(ApiErrorCode.SUPABASE_NOT_CONFIGURED, 503)
    }
    return NextResponse.json({
      ok: true,
      isDemo: true,
      ...apiWarningFields(ApiWarningCode.DEMO_EXTENSION_CONNECT),
    })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    const errorBody = await apiError(ApiErrorCode.AUTH_REQUIRED, 401).json()
    return NextResponse.json({ ok: false, ...errorBody }, { status: 401 })
  }

  const now = new Date().toISOString()
  const { error } = await supabase
    .from('profiles')
    .update({ extension_connected_at: now, updated_at: now })
    .eq('id', user.id)

  if (error) {
    const errorBody = await apiError(ApiErrorCode.GENERIC, 500, undefined, error.message).json()
    return NextResponse.json({ ok: false, ...errorBody }, { status: 500 })
  }

  return NextResponse.json({ ok: true, extension_connected_at: now })
}
