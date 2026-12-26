import { useDroppable } from '@dnd-kit/core'
import { PlusIcon } from '@phosphor-icons/react'
import { PlayerToken } from '@/components/player-token'
import { cn } from '@/lib/utils'
import type { PlayerData } from './types'

interface GapProps {
  slot: number
  /** What a tap does, such as "Place the song here" */
  label: string
  /** Leave out if the user cannot choose this gap now */
  onChoose?: (slot: number) => void
  bettor: PlayerData | undefined
  isWinningBet: boolean
}

/** The space between two cards. Tap it, or drop the record on it. */
export function Gap({ slot, label, onChoose, bettor, isWinningBet }: GapProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `gap-${slot}`,
    data: { slot },
    disabled: !onChoose,
  })
  const bet = bettor && (
    <span className="flex w-14 flex-col items-center gap-1 text-center text-xs font-bold text-foreground">
      <PlayerToken
        name={bettor.displayName}
        seatIndex={bettor.seatIndex}
        className={cn(isWinningBet && 'animate-bounce ring-4 ring-success')}
      />
      <span className="w-full truncate">{bettor.displayName}</span>
    </span>
  )

  if (!onChoose) {
    return bet ? (
      <div className="flex h-full items-center">{bet}</div>
    ) : (
      <div className="w-2 shrink-0" />
    )
  }

  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-label={label}
      onClick={() => onChoose(slot)}
      className="group flex h-full w-14 shrink-0 flex-col items-center justify-center gap-2 outline-none"
    >
      {bet}
      <span
        className={cn(
          'flex h-24 w-10 items-center justify-center rounded-xl border-3 border-dashed border-primary bg-primary/10 text-primary transition-all duration-150 group-hover:border-solid group-hover:bg-primary group-hover:text-ink group-focus-visible:ring-4 group-focus-visible:ring-foreground/70',
          !bet && 'group-hover:h-36',
          isOver && 'border-solid bg-primary text-ink',
          isOver && !bet && 'h-44',
        )}
      >
        <PlusIcon weight="bold" className="size-5" />
      </span>
    </button>
  )
}
