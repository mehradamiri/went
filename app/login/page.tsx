import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { AuthForm } from '@/components/AuthForm'

export const dynamic = 'force-dynamic'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>
}) {
  if (await getCurrentUser()) redirect('/')
  const { mode } = await searchParams

  return <AuthForm mode={mode === 'signup' ? 'signup' : 'signin'} />
}
