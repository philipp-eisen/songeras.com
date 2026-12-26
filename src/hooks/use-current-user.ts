import { authClient } from '@/lib/auth-client'

const GUEST_EMAIL_DOMAIN = 'guest.songgame.local'

export function useCurrentUser() {
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  return {
    user,
    isPending,
    isGuest: user?.email.endsWith(GUEST_EMAIL_DOMAIN) ?? false,
  }
}
