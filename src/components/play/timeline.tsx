import { useDraggable, useDroppable } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'motion/react'
import { Fragment } from 'react'
import { cn } from '@/lib/utils'
import { Gap } from './gap'
import { PlacedCard } from './placed-card'
import { SongCard } from './song-card'
import type { GameData, TimelineData } from './types'
import type { RoundResult } from '@/lib/turn'

interface TimelineProps {
  game: GameData
  timeline: TimelineData
  /** The gap with the song of this round */
  placedSlot: number | undefined
  result: RoundResult | null
  canMove: boolean
  gapLabel: string
  /** Leave out if the user cannot choose a gap now */
  onChooseGap?: (slot: number) => void
}

/** The tray with the cards of the active player, from old to new. */
export function Timeline({ timeline, ...props }: TimelineProps) {
  return (
    <section
      aria-label={`${timeline.displayName}'s timeline`}
      className="overflow-hidden bg-background-deep pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
    >
      <div className="mx-auto mb-2 flex max-w-5xl items-center justify-between px-5 font-bold text-foreground/80">
        <span>Older</span>
        <span className="font-display text-lg text-foreground">
          {timeline.isCurrentUser
            ? 'Your timeline'
            : `${timeline.displayName}'s timeline`}
        </span>
        <span>Newer</span>
      </div>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={timeline.playerId}
          className="overflow-x-auto"
          initial={{ x: 300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -300, opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <Cards timeline={timeline} {...props} />
        </motion.div>
      </AnimatePresence>
    </section>
  )
}

function Cards({
  game,
  timeline,
  placedSlot,
  result,
  canMove,
  gapLabel,
  onChooseGap,
}: TimelineProps) {
  const bets = game.currentRound?.bets ?? []

  return (
    <ol className="mx-auto flex h-52 w-max items-center px-6 sm:h-60">
      {Array.from({ length: timeline.cards.length + 1 }, (_, slot) => {
        const card = timeline.cards.at(slot)
        const bet = bets.find(({ slotIndex }) => slotIndex === slot)
        // Only one bet fits in a gap, but the song can go on top of a bet.
        const canChoose = slot !== placedSlot && (canMove || !bet)
        return (
          <Fragment key={slot === timeline.cards.length ? 'end' : card?._id}>
            {slot === placedSlot && (
              <li className="mx-2" ref={showInCenter}>
                <DraggableCard slot={slot} disabled={!canMove}>
                  <PlacedCard result={result} />
                </DraggableCard>
              </li>
            )}
            {(slot !== placedSlot || bet) && (
              <li className="h-full">
                <Gap
                  slot={slot}
                  label={`${gapLabel} ${describeGap(timeline, slot)}`}
                  onChoose={canChoose ? onChooseGap : undefined}
                  bettor={game.players.find(
                    ({ _id }) => _id === bet?.bettorPlayerId,
                  )}
                  isWinningBet={
                    bet !== undefined &&
                    result?.winningBettor?._id === bet.bettorPlayerId
                  }
                />
              </li>
            )}
            {card && (
              <motion.li layout="position">
                <SongCard card={card} />
              </motion.li>
            )}
          </Fragment>
        )
      })}
    </ol>
  )
}

/** On a small screen, the other players must also see where the card went. */
const showInCenter = (element: HTMLElement | null) =>
  element?.scrollIntoView({
    behavior: 'smooth',
    inline: 'center',
    block: 'nearest',
  })

function describeGap({ cards }: TimelineData, slot: number): string {
  const before = cards.at(slot)?.releaseYear
  const after = slot > 0 ? cards[slot - 1].releaseYear : undefined
  if (after === undefined) return `before ${before}`
  if (before === undefined) return `after ${after}`
  return `between ${after} and ${before}`
}

interface DraggableCardProps {
  slot: number
  disabled: boolean
  children: React.ReactNode
}

function DraggableCard({ slot, disabled, children }: DraggableCardProps) {
  // The card is also a target, so a short drag puts it back.
  const { setNodeRef: setTargetRef } = useDroppable({
    id: 'placed-card',
    data: { slot },
    disabled,
  })
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: 'placed-card',
    disabled,
  })
  return (
    <div
      ref={(element) => {
        setNodeRef(element)
        setTargetRef(element)
      }}
      {...listeners}
      className={cn(
        !disabled && 'cursor-grab touch-none',
        isDragging && 'opacity-30',
      )}
    >
      {children}
    </div>
  )
}
