import { AuthForm } from '@/components/auth/auth-form'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; next?: string }>
}) {
  const params = await searchParams

  return <AuthForm mode="login" message={params.message} next={params.next} />
}
