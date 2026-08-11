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
import { isSupabaseConfigured } from '@/lib/supabase/config'

type AuthMode = 'login' | 'register'

const messageMap: Record<string, string> = {
  'supabase-not-configured':
    'Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable auth.',
  'check-email': 'Check your email and click the confirmation link to activate your account.',
  'missing-confirmation-code': 'The confirmation link is missing its verification code.',
  'email rate limit exceeded':
    'Too many confirmation emails were requested. Please wait a while before trying again.',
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
  const isLogin = mode === 'login'
  const action = isLogin ? signIn : signUp
  const title = isLogin ? 'Sign in to MENA AI' : 'Create your workspace'
  const description = isLogin
    ? 'Continue to your AI marketing dashboard.'
    : 'Start the MVP flow with a free workspace.'
  const resolvedMessage = message ? messageMap[message] ?? message : null

  return (
    <main className="grid min-h-screen place-items-center bg-muted/25 px-4 py-10">
      <div className="grid w-full max-w-md gap-5">
        <Link href="/" className="mx-auto" aria-label="MENA AI home">
          <Logo />
        </Link>

        <Card className="rounded-lg">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <Badge variant={isSupabaseConfigured ? 'secondary' : 'destructive'}>
                {isSupabaseConfigured ? 'Supabase ready' : 'Setup needed'}
              </Badge>
              <Badge variant="outline">{isLogin ? 'Login' : 'Register'}</Badge>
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
                    <Label htmlFor="full_name">Full name</Label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="full_name" name="full_name" className="pl-8" placeholder="Layla Haddad" />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="business_name">Business name</Label>
                    <Input id="business_name" name="business_name" placeholder="Layla Beauty Salon" />
                  </div>
                </>
              )}

              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="pl-8"
                    placeholder="you@business.com"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    className="pl-8"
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
                {isLogin ? 'Sign in' : 'Create account'}
                <ArrowRight data-icon="inline-end" />
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              {isLogin ? 'No account yet?' : 'Already have an account?'}{' '}
              <Link
                href={isLogin ? '/register' : '/login'}
                className="font-medium text-primary hover:underline"
              >
                {isLogin ? 'Create one' : 'Sign in'}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
