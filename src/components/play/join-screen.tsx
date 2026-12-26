import { useRouter } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { ErrorText } from '@/components/error-text'
import { Notice } from '@/components/notice'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAsyncAction } from '@/hooks/use-async-action'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getSavedName, saveName } from '@/lib/player-name'
import { ensureSignedIn } from '@/lib/sign-in'
import { api } from '../../../convex/_generated/api'
import { MAX_NAME_LENGTH } from '../../../shared/game-rules'

/** Asks for a name before a new player enters the lobby. */
export function JoinScreen({ joinCode }: { joinCode: string }) {
  const { user, isPending, isGuest } = useCurrentUser()

  return (
    <Page>
      {isPending ? (
        <Notice title="One moment..." isLoading />
      ) : (
        <JoinForm
          joinCode={joinCode}
          accountName={user && !isGuest ? user.name.split(' ')[0] : ''}
        />
      )}
    </Page>
  )
}

interface JoinFormProps {
  joinCode: string
  accountName: string
}

function JoinForm({ joinCode, accountName }: JoinFormProps) {
  const router = useRouter()
  const joinByCode = useMutation(api.games.joinByCode)
  const { run, pending, error } = useAsyncAction('We could not join the game')
  const [name, setName] = useState(() => getSavedName() || accountName)

  return (
    <Notice
      title="You are invited!"
      description={`Choose a name to join game ${joinCode.toUpperCase()}.`}
    >
      <form
        className="flex w-full flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim() || pending) return
          void run(async () => {
            saveName(name)
            await ensureSignedIn()
            await joinByCode({ joinCode, displayName: name })
            await router.invalidate()
          })
        }}
      >
        <Input
          autoFocus
          aria-label="Your name"
          placeholder="Your name"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-16 text-center font-display text-2xl font-normal"
        />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" size="lg" disabled={pending || !name.trim()}>
          {pending ? 'Joining...' : 'Join the game'}
        </Button>
      </form>
    </Notice>
  )
}
