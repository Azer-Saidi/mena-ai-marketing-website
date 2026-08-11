import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

function getSafeNext(value: string | null) {
  return value?.startsWith('/') && !value.startsWith('//') ? value : '/dashboard'
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = getSafeNext(requestUrl.searchParams.get('next'))

  if (!isSupabaseConfigured) {
    return NextResponse.redirect(new URL('/login?message=supabase-not-configured', requestUrl))
  }

  if (!code) {
    return NextResponse.redirect(new URL('/login?message=missing-confirmation-code', requestUrl))
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    const message = encodeURIComponent(error.message)
    return NextResponse.redirect(new URL(`/login?message=${message}`, requestUrl))
  }

  return NextResponse.redirect(new URL(next, requestUrl))
}
