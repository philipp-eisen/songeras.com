import { authClient } from '@/lib/auth-client'

export const signInWithGoogle = () =>
  authClient.signIn.social({
    provider: 'google',
    callbackURL: window.location.pathname + window.location.search,
  })

/** Use the current account, or make a guest account. */
export async function ensureSignedIn() {
  const { data: session } = await authClient.getSession()
  if (session) return
  const { error } = await authClient.signIn.anonymous()
  if (error) throw new Error('We could not start a guest session. Try again.')
}
