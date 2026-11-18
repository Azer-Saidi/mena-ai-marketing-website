'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

function getString(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

function getRedirectPath(formData: FormData) {
  const next = getString(formData, 'next')
  return next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'
}

export async function signIn(formData: FormData) {
  if (!isSupabaseConfigured) {
    redirect('/login?message=supabase-not-configured')
  }

  const email = getString(formData, 'email')
  const password = getString(formData, 'password')
  const next = getRedirectPath(formData)
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    redirect(`/login?message=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`)
  }

  redirect(next)
}

export async function signUp(formData: FormData) {
  if (!isSupabaseConfigured) {
    redirect('/register?message=supabase-not-configured')
  }

  const email = getString(formData, 'email')
  const password = getString(formData, 'password')
  const fullName = getString(formData, 'full_name')
  const businessName = getString(formData, 'business_name')
  const supabase = await createClient()
  const requestOrigin = (await headers()).get('origin')
  const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const siteOrigin = productionDomain
    ? `https://${productionDomain}`
    : process.env.NEXT_PUBLIC_SITE_URL ?? requestOrigin ?? ''

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: siteOrigin
        ? `${siteOrigin.replace(/\/$/, '')}/auth/callback?next=${encodeURIComponent('/dashboard')}`
        : undefined,
      data: {
        full_name: fullName,
        business_name: businessName,
      },
    },
  })

  if (error) {
    redirect(`/register?message=${encodeURIComponent(error.message)}`)
  }

  redirect('/login?message=check-email')
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }

  redirect('/')
}
