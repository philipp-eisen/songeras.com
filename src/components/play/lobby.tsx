import { PlusIcon } from '@phosphor-icons/react'
import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { ErrorText } from '@/components/error-text'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAsyncAction } from '@/hooks/use-async-action'
import { saveName } from '@/lib/player-name'
import { api } from '../../../convex/_generated/api'
import { MAX_NAME_LENGTH } from '../../../shared/game-rules'
import { GameBar } from './game-bar'
import { Invite } from './invite'
import { LobbyPlayer } from './lobby-player'
import type { GameData, PlayerData } from './types'

export function Lobby({ game }: { game: GameData }) {
  const navigate = useNavigate()
  const { run, pending, error } = useAsyncAction(
    'This did not work. Try again.',
  )
  const startGame = useMutation(api.games.start)
  const deleteGame = useMutation(api.games.deleteGame)
  const leaveGame = useMutation(api.games.leave)
  const removePlayer = useMutation(api.games.removeLocalPlayer)
  const renamePlayer = useMutation(api.games.renamePlayer)

  const { players, isCurrentUserHost: isHost, _id: gameId } = game
  const isLocal = game.mode === 'hostOnly'
  const host = players.find(({ isHostSeat }) => isHostSeat)

  const handleExit = () =>
    run(async () => {
      await (isHost ? deleteGame({ gameId }) : leaveGame({ gameId }))
      await navigate({ to: '/' })
    })

  const getRename = (player: PlayerData) => {
    if (!player.isCurrentUser && !(isLocal && isHost)) return undefined
    return (displayName: string) => {
      if (player.isCurrentUser || player.isHostSeat) saveName(displayName)
      void run(() => renamePlayer({ playerId: player._id, displayName }))
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <GameBar>
        <p className="truncate text-center font-bold">
          {game.playlistName} · first to {game.winCondition} cards
        </p>
      </GameBar>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 pb-6 pt-4">
        {!isLocal && isHost && <Invite joinCode={game.joinCode} />}

        <section className="space-y-4">
          <h1 className="font-display text-3xl">
            {isLocal ? 'Who plays?' : `Players (${players.length})`}
          </h1>
          <ul className="grid gap-3 sm:grid-cols-2">
            {players.map((player) => (
              <LobbyPlayer
                key={player._id}
                player={player}
                onRename={getRename(player)}
                onRemove={
                  isHost && isLocal && !player.isHostSeat
                    ? () => run(() => removePlayer({ playerId: player._id }))
                    : undefined
                }
              />
            ))}
          </ul>
          {isLocal && isHost && <AddPlayer game={game} />}
        </section>

        <div className="space-y-3 max-sm:mt-auto">
          <ErrorText>{error}</ErrorText>
          {isHost ? (
            <Button
              size="lg"
              className="w-full"
              onClick={() => run(() => startGame({ gameId }))}
              disabled={pending}
            >
              {players.length === 1
                ? 'Play solo'
                : `Play with ${players.length} players`}
            </Button>
          ) : (
            <p className="text-center font-display text-2xl">
              Waiting for {host?.displayName ?? 'the host'} to start...
            </p>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="mx-auto flex bg-transparent"
            onClick={handleExit}
            disabled={pending}
          >
            {isHost ? 'Cancel game' : 'Leave game'}
          </Button>
        </div>
      </main>
    </div>
  )
}

function AddPlayer({ game }: { game: GameData }) {
  const addPlayer = useMutation(api.games.addLocalPlayer)
  const { run, pending, error } = useAsyncAction('We could not add the player')
  const [name, setName] = useState('')

  return (
    <>
      <form
        className="flex gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim() || pending) return
          void run(async () => {
            await addPlayer({ gameId: game._id, displayName: name })
            setName('')
          })
        }}
      >
        <Input
          aria-label="Name of the new player"
          placeholder="Add a player"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={pending || !name.trim()}
        >
          <PlusIcon weight="bold" />
          Add
        </Button>
      </form>
      <ErrorText>{error}</ErrorText>
    </>
  )
}
