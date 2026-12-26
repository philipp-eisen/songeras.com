import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { ErrorText } from '@/components/error-text'
import { Badge } from '@/components/ui/badge'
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
import { api } from '../../../convex/_generated/api'
import { InvitePlayersCard } from './invite-players-card'
import { PulsingCta } from './pulsing-cta'
import type { GameData } from './types'

interface LobbyViewProps {
  game: GameData
}

export function LobbyView({ game }: LobbyViewProps) {
  const navigate = useNavigate()
  const isHost = game.isCurrentUserHost

  const startGame = useMutation(api.games.start)
  const addLocalPlayer = useMutation(api.games.addLocalPlayer)
  const removeLocalPlayer = useMutation(api.games.removeLocalPlayer)
  const deleteGame = useMutation(api.games.deleteGame)
  const leaveGame = useMutation(api.games.leave)

  const { run, pending, error } = useAsyncAction('Action failed')
  const [newPlayerName, setNewPlayerName] = useState('')

  const handleAddPlayer = () =>
    run(async () => {
      await addLocalPlayer({
        gameId: game._id,
        displayName: newPlayerName.trim(),
      })
      setNewPlayerName('')
    })

  const handleDelete = () => {
    if (!confirm('Are you sure you want to delete this game?')) return
    return run(async () => {
      await deleteGame({ gameId: game._id })
      await navigate({ to: '/' })
    })
  }

  const handleLeave = () =>
    run(async () => {
      await leaveGame({ gameId: game._id })
      await navigate({ to: '/' })
    })

  return (
    <div className="space-y-4">
      {game.mode === 'sidecars' && (
        <InvitePlayersCard joinCode={game.joinCode} />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lobby</CardTitle>
          <CardDescription>
            {game.mode === 'sidecars'
              ? 'Waiting for players to join'
              : 'Add players to the game'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">
              Players ({game.players.length})
            </p>
            {game.players.map((player) => (
              <div
                key={player._id}
                className="flex items-center justify-between rounded-lg border p-2"
              >
                <div className="flex items-center gap-2">
                  <span>{player.displayName}</span>
                  {player.isHostSeat && <Badge variant="outline">Host</Badge>}
                  {player.isCurrentUser && <Badge>You</Badge>}
                </div>
                {isHost && !player.isHostSeat && game.mode === 'hostOnly' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      run(() => removeLocalPlayer({ playerId: player._id }))
                    }
                    disabled={pending}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
          </div>

          {isHost && game.mode === 'hostOnly' && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void handleAddPlayer()
              }}
            >
              <Input
                aria-label="Player name"
                placeholder="Player name"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
              />
              <Button type="submit" disabled={pending || !newPlayerName.trim()}>
                Add
              </Button>
            </form>
          )}

          <ErrorText>{error}</ErrorText>

          <div className="flex gap-2">
            {isHost ? (
              <>
                <PulsingCta>
                  <Button
                    onClick={() => run(() => startGame({ gameId: game._id }))}
                    disabled={pending || game.players.length === 0}
                  >
                    Start Game
                  </Button>
                </PulsingCta>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={pending}
                >
                  Delete Game
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                onClick={handleLeave}
                disabled={pending}
              >
                Leave Game
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 text-sm">
          <div>Mode:</div>
          <div>
            {game.mode === 'hostOnly' ? 'Single Device' : 'Multi-Device'}
          </div>
          <div>Tokens:</div>
          <div>
            {game.useTokens
              ? `Yes (${game.startingTokens} start, ${game.maxTokens} max)`
              : 'No'}
          </div>
          <div>Win at:</div>
          <div>{game.winCondition} cards</div>
          <div>Deck:</div>
          <div>{game.deckRemaining} cards</div>
        </CardContent>
      </Card>
    </div>
  )
}
