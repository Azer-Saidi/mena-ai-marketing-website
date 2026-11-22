import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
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
