import { AuthForm } from '@/components/auth/auth-form'

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>
}) {
  const params = await searchParams

  return <AuthForm mode="register" message={params.message} />
}
