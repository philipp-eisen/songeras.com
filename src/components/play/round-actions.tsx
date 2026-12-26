import { CoinsIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { TRADE_COST } from '../../../shared/game-rules'
import type { ReactNode } from 'react'
import type { useRound } from '@/hooks/use-round'
import type { Turn } from '@/lib/turn'
import type { GameData } from './types'

interface RoundActionsProps {
  phase: GameData['phase']
  turn: Turn
  round: ReturnType<typeof useRound>
}

/** At most one large button, for the next step, and small extras. */
export function RoundActions({ phase, turn, round }: RoundActionsProps) {
  const { claimant, canAdvance, canSkip, canBuyCard } = turn
  const { pending } = round

  // Placing the song removes the gap that had the focus, so the next step takes it.
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 empty:hidden sm:gap-3 sm:justify-start">
      {phase === 'awaitingReveal' && canAdvance && (
        <Button
          autoFocus={turn.isMyTurn}
          size="lg"
          className="max-sm:h-14 max-sm:px-5"
          onClick={round.reveal}
        >
          Reveal!
        </Button>
      )}
      {phase === 'revealed' && canAdvance && (
        <Button
          autoFocus={turn.isMyTurn}
          size="lg"
          className="max-sm:h-14 max-sm:px-5"
          onClick={round.next}
        >
          Next round
        </Button>
      )}
      {claimant && (
        <CoinButton
          price="+1"
          onClick={() => round.claim(claimant)}
          disabled={pending}
        >
          I named it
        </CoinButton>
      )}
      {canSkip && (
        <CoinButton price="1" onClick={round.skip} disabled={pending}>
          Skip song
        </CoinButton>
      )}
      {canBuyCard && (
        <CoinButton
          price={String(TRADE_COST)}
          onClick={round.buyCard}
          disabled={pending}
        >
          Buy a card
        </CoinButton>
      )}
    </div>
  )
}

interface CoinButtonProps {
  price: string
  onClick: () => void
  disabled: boolean
  children: ReactNode
}

function CoinButton({ price, children, ...props }: CoinButtonProps) {
  return (
    <Button variant="ghost" className="max-sm:px-4" {...props}>
      {children}
      <span className="flex items-center gap-1 text-primary">
        {price}
        <CoinsIcon weight="fill" aria-label="coins" />
      </span>
    </Button>
  )
}
