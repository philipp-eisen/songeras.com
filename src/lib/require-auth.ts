import { redirect } from '@tanstack/react-router'

/** Use as `beforeLoad` on routes that need a signed-in user. */
export function requireAuth({
  context,
}: {
  context: { isAuthenticated: boolean }
}) {
  if (!context.isAuthenticated) throw redirect({ to: '/' })
}
