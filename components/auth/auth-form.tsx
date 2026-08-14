'use client'

import Link from 'next/link'
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { signIn, signUp } from '@/app/auth/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
    <main className="grid min-h-screen place-items-center bg-muted/25 px-4 py-10">
      <div className="grid w-full max-w-md gap-5">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="mx-auto" aria-label={t('common.homeAria')}>
            <Logo />
          </Link>
          <LanguageSwitcher variant="outline" />
        </div>

        <Card className="rounded-lg">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <Badge variant={isSupabaseConfigured ? 'secondary' : 'destructive'}>
                {isSupabaseConfigured ? t('auth.supabaseReady') : t('auth.setupNeeded')}
              </Badge>
              <Badge variant="outline">
                {isLogin ? t('auth.login.badge') : t('auth.register.badge')}
              </Badge>
            </div>
            <CardTitle className="text-2xl">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={action} className="grid gap-4">
              <input type="hidden" name="next" value={next ?? '/dashboard'} />

              {!isLogin && (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="full_name">{t('auth.fullName')}</Label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="full_name"
                        name="full_name"
                        className="ps-8"
                        placeholder="Layla Haddad"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="business_name">{t('auth.businessName')}</Label>
                    <Input
                      id="business_name"
                      name="business_name"
                      placeholder="Layla Beauty Salon"
                    />
                  </div>
                </>
              )}

              <div className="grid gap-2">
                <Label htmlFor="email">{t('auth.email')}</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="ps-8"
                    placeholder="you@business.com"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">{t('auth.password')}</Label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    className="ps-8"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              {resolvedMessage && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {resolvedMessage}
                </p>
              )}

              <Button className="mt-2 gap-2" type="submit">
                {isLogin ? t('auth.signIn') : t('auth.createAccount')}
                <ArrowRight data-icon="inline-end" />
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              {isLogin ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
              <Link
                href={isLogin ? '/register' : '/login'}
                className="font-medium text-primary hover:underline"
              >
                {isLogin ? t('auth.createOne') : t('auth.signIn')}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
