'use client'

import Link from 'next/link'
import { ArrowRight, LockKeyhole, Mail, Sparkles, UserRound } from 'lucide-react'
import { signIn, signUp } from '@/app/auth/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useApp } from '@/components/providers'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import type { TranslationKey } from '@/lib/i18n'

type AuthMode = 'login' | 'register'

const messageKeyMap: Record<string, TranslationKey> = {
  'supabase-not-configured': 'auth.error.supabaseNotConfigured',
  'check-email': 'auth.error.checkEmail',
  'missing-confirmation-code': 'auth.error.missingConfirmationCode',
  'email rate limit exceeded': 'auth.error.emailRateLimit',
}

export function AuthForm({
  mode,
  message,
  next,
}: {
  mode: AuthMode
  message?: string
  next?: string
}) {
  const { t } = useApp()
  const isLogin = mode === 'login'
  const action = isLogin ? signIn : signUp
  const title = isLogin ? t('auth.login.title') : t('auth.register.title')
  const description = isLogin ? t('auth.login.desc') : t('auth.register.desc')
  const resolvedMessage = message
    ? messageKeyMap[message]
      ? t(messageKeyMap[message])
      : message
    : null

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 sm:px-8 sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute -end-32 -top-40 size-[28rem] rounded-full bg-primary/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -start-40 size-[30rem] rounded-full bg-accent/20 blur-3xl" />
      <div className="relative mx-auto flex min-h-[calc(100svh-3rem)] w-full max-w-6xl flex-col">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label={t('common.homeAria')} className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Logo />
          </Link>
          <LanguageSwitcher variant="outline" />
        </header>

        <div className="grid flex-1 items-center gap-10 py-12 md:grid-cols-[0.85fr_1fr] md:gap-10 md:py-8 lg:gap-20 lg:py-16">
          <section className="hidden max-w-xl md:block">
            <div className="mb-8 inline-flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-sm">
              <Sparkles aria-hidden="true" className="size-6" />
            </div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary">MENA AI</p>
            <p aria-hidden="true" className="max-w-lg text-5xl font-semibold leading-[1.08] tracking-tight text-foreground xl:text-6xl">
              {isLogin ? t('auth.login.title') : t('auth.register.title')}
            </p>
            <p className="mt-6 max-w-md text-lg leading-8 text-muted-foreground">{description}</p>
            <div className="mt-10 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" />
              <span>{isSupabaseConfigured ? t('auth.supabaseReady') : t('auth.setupNeeded')}</span>
              <span className="h-4 border-s border-border" />
              <span>{isLogin ? t('auth.login.badge') : t('auth.register.badge')}</span>
            </div>
            <div aria-hidden="true" className="mt-12 h-px w-36 bg-gradient-to-r from-primary/70 to-transparent" />
          </section>

          <section className="mx-auto w-full max-w-md rounded-3xl border border-border/70 bg-card/90 p-6 shadow-2xl shadow-primary/5 backdrop-blur-xl sm:p-9">
            <div className="mb-8 flex items-center justify-between gap-3">
              <div>
                <Badge variant={isSupabaseConfigured ? 'secondary' : 'destructive'} className="mb-5">
                  {isSupabaseConfigured ? t('auth.supabaseReady') : t('auth.setupNeeded')}
                </Badge>
                <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </div>
            </div>

            <form action={action} className="grid gap-5">
              <input type="hidden" name="next" value={next ?? '/dashboard'} />

              {!isLogin && (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="full_name">{t('auth.fullName')}</Label>
                    <div className="relative">
                      <UserRound aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="full_name" name="full_name" className="h-12 rounded-xl ps-10" placeholder="Layla Haddad" autoComplete="name" />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="business_name">{t('auth.businessName')}</Label>
                    <Input id="business_name" name="business_name" className="h-12 rounded-xl" placeholder="Layla Beauty Salon" autoComplete="organization" />
                  </div>
                </>
              )}

              <div className="grid gap-2">
                <Label htmlFor="email">{t('auth.email')}</Label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" name="email" type="email" autoComplete="email" className="h-12 rounded-xl ps-10" placeholder="you@business.com" required />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">{t('auth.password')}</Label>
                <div className="relative">
                  <LockKeyhole aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} className="h-12 rounded-xl ps-10" minLength={6} required />
                </div>
              </div>

              {resolvedMessage && (
                <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{resolvedMessage}</p>
              )}

              <Button className="mt-1 h-12 rounded-xl gap-2 text-base shadow-lg shadow-primary/15" type="submit">
                {isLogin ? t('auth.signIn') : t('auth.createAccount')}
                <ArrowRight data-icon="inline-end" />
              </Button>
            </form>

            <p className="mt-7 text-center text-sm text-muted-foreground">
              {isLogin ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
              <Link href={isLogin ? '/register' : '/login'} className="font-semibold text-primary underline-offset-4 hover:underline">
                {isLogin ? t('auth.createOne') : t('auth.signIn')}
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}
