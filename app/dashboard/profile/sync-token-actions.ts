'use server'

import { randomUUID } from 'crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

async function getAuthenticatedUserId() {
  if (!isSupabaseConfigured) return null

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user?.id ?? null
}

export async function ensureProductsSyncToken(): Promise<string | null> {
  const userId = await getAuthenticatedUserId()
  if (!userId) return null

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('products_sync_token')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    return null
  }

  if (data?.products_sync_token) {
    return data.products_sync_token
  }

  const token = randomUUID()
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ products_sync_token: token, updated_at: new Date().toISOString() })
    .eq('id', userId)

  if (updateError) {
    return null
  }

  return token
}

export async function regenerateProductsSyncToken(): Promise<{ token: string | null; error?: string }> {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    redirect('/login?next=/dashboard/profile')
  }

  const supabase = await createClient()
  const token = randomUUID()

  const { error } = await supabase
    .from('profiles')
    .update({ products_sync_token: token, updated_at: new Date().toISOString() })
    .eq('id', userId)

  if (error) {
    return { token: null, error: error.message }
  }

  revalidatePath('/dashboard/profile')
  return { token }
}
