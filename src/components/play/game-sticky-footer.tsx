import { CursorClickIcon, EyeIcon, HourglassIcon } from '@phosphor-icons/react'

import { ErrorText } from '@/components/error-text'
import { cn } from '@/lib/utils'
import { usePlayGameStore, useTurn } from '@/stores/play-game-store'
import { ActionButtons } from './action-buttons'
import type { Icon } from '@phosphor-icons/react'
import type { GameData } from './types'

export function GameStickyFooter({ game }: { game: GameData }) {
  const { activePlayer, isActivePlayer } = useTurn()
  const error = usePlayGameStore((state) => state.action.error)
  const PhaseIcon = PHASE_ICONS[game.phase]

  return (
    <div className="sticky bottom-0 z-30 space-y-1 border-t bg-background/95 px-4 py-2 backdrop-blur-sm">
      <ErrorText>{error}</ErrorText>
      <div className="flex items-center justify-between gap-3">
        <div
          className={cn(
            'flex items-center gap-1.5 text-xs',
            isActivePlayer ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          <PhaseIcon
            weight="duotone"
            className={cn('size-3.5', isActivePlayer && 'animate-pulse')}
          />
          <span className="font-medium">
            {getPhaseLabel(
              game.phase,
              isActivePlayer,
              activePlayer?.displayName ?? 'Someone',
            )}
          </span>
        </div>
        {activePlayer && (
          <ActionButtons game={game} activePlayer={activePlayer} />
        )}
      </div>
    </div>
  )
}

const PHASE_ICONS: Record<GameData['phase'], Icon> = {
  lobby: HourglassIcon,
  awaitingPlacement: CursorClickIcon,
  awaitingReveal: EyeIcon,
  revealed: EyeIcon,
  finished: HourglassIcon,
}

function getPhaseLabel(
  phase: GameData['phase'],
  isActivePlayer: boolean,
  playerName: string,
): string {
  switch (phase) {
    case 'awaitingPlacement':
      return isActivePlayer ? 'Your turn' : `${playerName}'s turn`
    case 'awaitingReveal':
      return isActivePlayer ? 'Ready to reveal' : `${playerName} revealing...`
    case 'revealed':
      return 'Result'
    default:
      return ''
  }
}
