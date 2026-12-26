import { useMutation } from 'convex/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePlayGameStore } from '@/stores/play-game-store'
import { api } from '../../../convex/_generated/api'
import type { GameData, PlayerData } from './types'

interface BetControlsProps {
  game: GameData
  bettor: PlayerData
}

export function BetControls({ game, bettor }: BetControlsProps) {
  const loading = usePlayGameStore((state) => state.action.loading)
  const runAction = usePlayGameStore((state) => state.runAction)
  const placeBet = useMutation(api.turns.placeBet)
  const [slot, setSlot] = useState('')

  const hasBet = game.currentRound?.bets.some(
    (bet) => bet.bettorPlayerId === bettor._id,
  )
  if (hasBet) {
    return (
      <p className="text-sm text-muted-foreground">
        You've already placed a bet this round
      </p>
    )
  }

  const handleBet = () =>
    runAction(() =>
      placeBet({
        gameId: game._id,
        actingPlayerId: bettor._id,
        slotIndex: Number(slot),
      }),
    )

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {game.phase === 'awaitingReveal'
          ? 'Last chance to place your bet!'
          : 'Bet on where the card should go (costs 1 token)'}
      </p>
      <div className="flex gap-2">
        <Input
          type="number"
          min={0}
          aria-label="Slot index"
          placeholder="Slot index to bet on"
          value={slot}
          onChange={(e) => setSlot(e.target.value)}
          className="w-48"
        />
        <Button
          variant="secondary"
          onClick={handleBet}
          disabled={loading || slot === ''}
        >
          Place Bet (1 Token)
        </Button>
      </div>
    </div>
  )
}
