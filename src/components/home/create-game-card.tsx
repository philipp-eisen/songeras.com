import { Link, useNavigate } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { ErrorText } from '@/components/error-text'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NoticeCard } from '@/components/notice-card'
import { useAsyncAction } from '@/hooks/use-async-action'
import { listMyPlaylistsQuery } from '@/lib/convex-queries'
import { api } from '../../../convex/_generated/api'
import { PlayerNamesField } from './player-names-field'
import { PlaylistField } from './playlist-field'
import type { Id } from '../../../convex/_generated/dataModel'

const MODES = [
  { value: 'hostOnly', label: 'Host Only (single device)' },
  { value: 'sidecars', label: 'Sidecars (multi-device)' },
] as const

export function CreateGameCard() {
  const navigate = useNavigate()
  const { data: playlists } = useSuspenseQuery(listMyPlaylistsQuery())
  const createGame = useMutation(api.games.create)
  const { run, pending, error } = useAsyncAction('Failed to create game')

  const [playlistId, setPlaylistId] = useState<Id<'playlists'> | null>(null)
  const [mode, setMode] = useState<'hostOnly' | 'sidecars'>('hostOnly')
  const [playerNames, setPlayerNames] = useState(['Player 1', 'Player 2'])

  if (playlists.length === 0) {
    return (
      <NoticeCard
        title="Create Game"
        description="Import a playlist first to create a game"
      >
        <Link
          to="/playlists"
          className={buttonVariants({ className: 'w-full' })}
        >
          Import a Playlist
        </Link>
      </NoticeCard>
    )
  }

  const handleCreate = (selectedId: Id<'playlists'>) =>
    run(async () => {
      const { joinCode } = await createGame({
        playlistId: selectedId,
        mode,
        playerNames:
          mode === 'hostOnly'
            ? playerNames.filter((name) => name.trim())
            : undefined,
      })
      await navigate({ to: '/play/$joinCode', params: { joinCode } })
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Game</CardTitle>
        <CardDescription>
          Start a new game with your imported playlists
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <PlaylistField
          playlists={playlists}
          value={playlistId}
          onChange={setPlaylistId}
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Game Mode</legend>
          <div className="flex gap-4">
            {MODES.map(({ value, label }) => (
              <label key={value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="accent-primary"
                />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {mode === 'hostOnly' ? (
          <PlayerNamesField names={playerNames} onChange={setPlayerNames} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Other players will join using the game code. They can sign in with
            Google or continue as guests.
          </p>
        )}

        <ErrorText>{error}</ErrorText>

        <Button
          onClick={() => playlistId && handleCreate(playlistId)}
          disabled={pending || !playlistId}
          className="w-full"
        >
          {pending ? 'Creating...' : 'Create Game'}
        </Button>
      </CardContent>
    </Card>
  )
}
