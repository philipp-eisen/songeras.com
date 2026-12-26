import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { ErrorText } from '@/components/error-text'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAsyncAction } from '@/hooks/use-async-action'
import { useCurrentUser } from '@/hooks/use-current-user'
import { authClient } from '@/lib/auth-client'
import { api } from '../../../convex/_generated/api'

const JOIN_CODE_LENGTH = 6

export function JoinGameCard() {
  const { user } = useCurrentUser()
  const navigate = useNavigate()
  const joinByCode = useMutation(api.games.joinByCode)
  const { run, pending, error } = useAsyncAction('Failed to join game')
  const [joinCode, setJoinCode] = useState('')

  const isComplete = joinCode.trim().length === JOIN_CODE_LENGTH

  const handleJoin = () =>
    run(async () => {
      if (!user) await authClient.signIn.anonymous()
      await joinByCode({ joinCode })
      await navigate({ to: '/play/$joinCode', params: { joinCode } })
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Join Game</CardTitle>
        <CardDescription>
          Enter a {JOIN_CODE_LENGTH}-character code to join a game
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (isComplete && !pending) void handleJoin()
          }}
        >
          <Input
            aria-label="Join code"
            placeholder="ABC123"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={JOIN_CODE_LENGTH}
            className="font-mono uppercase"
          />
          <Button type="submit" disabled={pending || !isComplete}>
            {pending ? 'Joining...' : 'Join'}
          </Button>
        </form>
        <ErrorText>{error}</ErrorText>
      </CardContent>
    </Card>
  )
}
