import {
  ArrowRightIcon,
  CoinIcon,
  EyeIcon,
  FastForwardIcon,
} from '@phosphor-icons/react'
import { useMutation } from 'convex/react'

import { Button } from '@/components/ui/button'
import { usePlayGameStore, useTurn } from '@/stores/play-game-store'
import { api } from '../../../convex/_generated/api'
import { TRADE_COST } from '../../../shared/game-rules'
import { PulsingCta } from './pulsing-cta'
import type { GameData, PlayerData } from './types'

interface ActionButtonsProps {
  game: GameData
  activePlayer: PlayerData
}

/** The buttons for what the current user can do in this phase. */
export function ActionButtons({ game, activePlayer }: ActionButtonsProps) {
  const { isActivePlayer, isHost, myPlayer } = useTurn()
  const loading = usePlayGameStore((state) => state.action.loading)
  const runAction = usePlayGameStore((state) => state.runAction)
  const playExitAnimation = usePlayGameStore((state) => state.playExitAnimation)

  const skipRound = useMutation(api.turns.skipRound)
  const revealCard = useMutation(api.turns.revealCard)
  const resolveRound = useMutation(api.turns.resolveRound)
  const tradeTokensForCard = useMutation(api.turns.tradeTokensForCard)
  const claimGuessToken = useMutation(api.turns.claimGuessToken)

  const { phase, useTokens, currentRound } = game
  const turnArgs = { gameId: game._id, actingPlayerId: activePlayer._id }

  const canAdvance = isActivePlayer || isHost
  const canSpendTokens = isActivePlayer && useTokens
  const canSkip =
    phase === 'awaitingPlacement' &&
    canSpendTokens &&
    activePlayer.tokenBalance >= 1
  const canTrade = canSpendTokens && activePlayer.tokenBalance >= TRADE_COST
  const canClaim =
    phase === 'revealed' &&
    useTokens &&
    myPlayer !== undefined &&
    myPlayer.tokenBalance < game.maxTokens &&
    !currentRound?.tokenClaimers.includes(myPlayer._id)

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {phase === 'awaitingReveal' && canAdvance && (
        <PulsingCta>
          <Button
            size="lg"
            onClick={() => runAction(() => revealCard(turnArgs))}
            disabled={loading}
          >
            <EyeIcon weight="duotone" className="size-5" />
            Reveal!
          </Button>
        </PulsingCta>
      )}
      {phase === 'revealed' && canAdvance && (
        <PulsingCta>
          <Button
            onClick={() =>
              runAction(async () => {
                await playExitAnimation()
                await resolveRound(turnArgs)
              })
            }
            disabled={loading}
          >
            <ArrowRightIcon weight="duotone" className="size-4" />
            Continue
          </Button>
        </PulsingCta>
      )}
      {canSkip && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => runAction(() => skipRound(turnArgs))}
          disabled={loading}
        >
          <FastForwardIcon weight="duotone" className="size-4" />
          Skip Song
        </Button>
      )}
      {canTrade && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => runAction(() => tradeTokensForCard(turnArgs))}
          disabled={loading}
        >
          <CoinIcon weight="duotone" className="size-4" />
          Auto-place
        </Button>
      )}
      {canClaim && (
        <Button
          variant="outline"
          onClick={() =>
            runAction(() =>
              claimGuessToken({
                gameId: game._id,
                actingPlayerId: myPlayer._id,
              }),
            )
          }
          disabled={loading}
        >
          <CoinIcon weight="duotone" className="size-4" />
          Claim Bonus
        </Button>
      )}
    </div>
  )
}
