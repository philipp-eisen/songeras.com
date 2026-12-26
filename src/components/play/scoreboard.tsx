import { CardsIcon, CoinsIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { PlayerToken } from '@/components/player-token'
import { cn } from '@/lib/utils'
import type { GameData, PlayerData, TimelineData } from './types'

interface ScoreboardProps {
  game: GameData
  timelines: Array<TimelineData>
}

export function Scoreboard({ game, timelines }: ScoreboardProps) {
  return (
    <ul className="flex min-w-0 gap-2 overflow-x-auto p-1">
      {game.players.map((player) => (
        <Score
          key={player._id}
          player={player}
          cardCount={
            timelines.find(({ playerId }) => playerId === player._id)?.cards
              .length ?? 0
          }
          winCondition={game.winCondition}
          showCoins={game.useTokens}
          isActive={player._id === game.currentRound?.activePlayerId}
        />
      ))}
    </ul>
  )
}

interface ScoreProps {
  player: PlayerData
  cardCount: number
  winCondition: number
  showCoins: boolean
  isActive: boolean
}

function Score({
  player,
  cardCount,
  winCondition,
  showCoins,
  isActive,
}: ScoreProps) {
  const ref = useRef<HTMLLIElement>(null)

  useEffect(() => {
    if (!isActive) return
    ref.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    })
  }, [isActive])

  return (
    <li
      ref={ref}
      aria-current={isActive || undefined}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-2xl bg-background-deep py-1.5 pl-1.5 pr-3 transition-colors',
        isActive && 'bg-white text-ink',
      )}
    >
      <PlayerToken name={player.displayName} seatIndex={player.seatIndex} />
      <div className="leading-tight">
        <p
          className={cn(
            'max-w-32 truncate font-extrabold',
            !isActive && 'max-sm:hidden',
          )}
        >
          {player.displayName}
          {player.isCurrentUser && ' (you)'}
        </p>
        <p
          className={cn(
            'flex gap-x-3 text-sm font-bold tabular-nums',
            !isActive && 'max-sm:flex-col',
          )}
        >
          <span
            className="flex items-center gap-1"
            title={`${cardCount} of ${winCondition} cards`}
          >
            <CardsIcon weight="fill" className="size-4" />
            {cardCount}/{winCondition}
          </span>
          {showCoins && (
            <span
              className="flex items-center gap-1"
              title={`${player.tokenBalance} coins`}
            >
              <CoinsIcon weight="fill" className="size-4" />
              {player.tokenBalance}
            </span>
          )}
        </p>
      </div>
    </li>
  )
}
