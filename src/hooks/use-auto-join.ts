import { useMutation } from 'convex/react'
import { useEffect, useRef, useState } from 'react'
import { useCurrentUser } from '@/hooks/use-current-user'
import { authClient } from '@/lib/auth-client'
import { getErrorMessage } from '@/lib/errors'
import { api } from '../../convex/_generated/api'

/**
 * Join the game when a user opens its link. This happens only on arrival, so a
 * player who leaves the game does not join it again.
 */
export function useAutoJoin(joinCode: string, isInGame: boolean) {
  const { user, isPending: isSessionPending } = useCurrentUser()
  const joinByCode = useMutation(api.games.joinByCode)
  const [isJoining, setIsJoining] = useState(!isInGame)
  const [error, setError] = useState<string | null>(null)
  const hasStarted = useRef(false)

  useEffect(() => {
    if (!isJoining || isSessionPending || hasStarted.current) return
    hasStarted.current = true

    const join = async () => {
      if (!user) await authClient.signIn.anonymous()
      await joinByCode({ joinCode })
    }
    join()
      .catch((err: unknown) =>
        setError(getErrorMessage(err, 'Failed to join game')),
      )
      .finally(() => setIsJoining(false))
  }, [isJoining, isSessionPending, user, joinByCode, joinCode])

  return { isJoining, error }
}
