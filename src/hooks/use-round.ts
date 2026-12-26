import { useMutation } from 'convex/react'
import { useState } from 'react'
import { getErrorMessage } from '@/lib/errors'
import { api } from '../../convex/_generated/api'
import type { GameData, PlayerData } from '@/components/play/types'
import type { Turn } from '@/lib/turn'

interface LocalRound {
  cardId: string | undefined
  /** The gap that the player chose, before the server confirms it */
  slot?: number
  error?: string
}

/** The actions of the current round, with their pending and error state. */
export function useRound(game: GameData, { activePlayer }: Turn) {
  const { currentRound, _id: gameId } = game
  const cardId = currentRound?.cardId
  const [pending, setPending] = useState(false)
  const [local, setLocal] = useState<LocalRound>({ cardId })
  // Local state from an earlier round has no meaning now.
  const { slot, error } = local.cardId === cardId ? local : {}

  const placeCard = useMutation(api.turns.placeCard)
  const placeBet = useMutation(api.turns.placeBet)
  const revealCard = useMutation(api.turns.revealCard)
  const resolveRound = useMutation(api.turns.resolveRound)
  const skipRound = useMutation(api.turns.skipRound)
  const buyCard = useMutation(api.turns.tradeTokensForCard)
  const claimToken = useMutation(api.turns.claimGuessToken)

  const run = async (action: () => Promise<unknown>, newSlot = slot) => {
    if (pending) return
    setPending(true)
    setLocal({ cardId, slot: newSlot })
    try {
      await action()
    } catch (err) {
      setLocal({
        cardId,
        error: getErrorMessage(err, 'This did not work. Try again.'),
      })
    } finally {
      setPending(false)
    }
  }

  const turnArgs = { gameId, actingPlayerId: activePlayer._id }
  return {
    pending,
    error: error ?? null,
    placedSlot: slot ?? currentRound?.placementIndex,
    place: (insertIndex: number) =>
      run(() => placeCard({ ...turnArgs, insertIndex }), insertIndex),
    bet: (bettor: PlayerData, slotIndex: number) =>
      run(() => placeBet({ gameId, actingPlayerId: bettor._id, slotIndex })),
    reveal: () => run(() => revealCard(turnArgs)),
    next: () => run(() => resolveRound(turnArgs)),
    skip: () => run(() => skipRound(turnArgs)),
    buyCard: () => run(() => buyCard(turnArgs)),
    claim: (claimant: PlayerData) =>
      run(() => claimToken({ gameId, actingPlayerId: claimant._id })),
  }
}
