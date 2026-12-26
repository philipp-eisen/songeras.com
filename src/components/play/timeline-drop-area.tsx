import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDownIcon } from '@phosphor-icons/react'

import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { GameCard } from './game-card'
import { MYSTERY_CARD_ID, TIMELINE_EMPTY_SLOT_ID } from './constants'
import { DraggableMysteryCard } from './round-timeline-card'
import { TimelineBoard } from './timeline-board'
import { TimelineCardWrapper } from './timeline-card-wrapper'
import type { ReactNode } from 'react'
import type { TimelineData } from './types'

interface TimelineDropAreaProps {
  timeline: TimelineData
  /** Card IDs in the timeline, with the mystery card if it is placed */
  items: Array<string>
  /** Whether the mystery card is being dragged now */
  isDragging: boolean
  dragDisabled: boolean
  cardStack: ReactNode
}

export function TimelineDropArea({
  timeline,
  items,
  isDragging,
  dragDisabled,
  cardStack,
}: TimelineDropAreaProps) {
  const isMobile = useIsMobile()
  const isPlaced = items.includes(MYSTERY_CARD_ID)

  return (
    <SortableContext
      items={items}
      strategy={
        isMobile ? verticalListSortingStrategy : horizontalListSortingStrategy
      }
    >
      <TimelineBoard
        cardStack={cardStack}
        className={
          isDragging && !isPlaced
            ? 'rounded-md ring-1 ring-primary/30'
            : undefined
        }
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
      >
        {items.length === 0 && (
          <TimelineEmptyDropSlot disabled={dragDisabled} />
        )}
        {items.map((id) => {
          if (id === MYSTERY_CARD_ID) {
            return (
              <SortableMysteryCard
                key={id}
                disabled={dragDisabled}
                isDragging={isDragging}
              />
            )
          }
          const card = timeline.cards.find(({ _id }) => _id === id)
          return card && <SortableTimelineCard key={id} id={id} card={card} />
        })}
      </TimelineBoard>
    </SortableContext>
  )
}

function TimelineEmptyDropSlot({ disabled }: { disabled?: boolean }) {
  const { isOver, setNodeRef } = useDroppable({
    id: TIMELINE_EMPTY_SLOT_ID,
    disabled,
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex shrink-0 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-all',
        // Mobile: wider drop zone, shorter height
        'h-32 w-full',
        // Desktop: standard card size
        'md:h-40 md:w-28',
        isOver
          ? 'scale-105 border-primary bg-primary/10'
          : 'border-muted-foreground/30 bg-muted/30',
        disabled && 'opacity-50',
      )}
    >
      <ArrowDownIcon
        weight="duotone"
        className={cn(
          'size-6 text-muted-foreground',
          !disabled && 'animate-bounce',
        )}
      />
      <span className="px-2 text-xs text-muted-foreground">
        Drop your first card here
      </span>
    </div>
  )
}

interface SortableMysteryCardProps {
  disabled?: boolean
  isDragging?: boolean
}

function SortableMysteryCard({
  disabled,
  isDragging,
}: SortableMysteryCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({
      id: MYSTERY_CARD_ID,
      disabled,
    })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'shrink-0 touch-none cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-30',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <DraggableMysteryCard />
    </div>
  )
}

interface SortableTimelineCardProps {
  id: string
  card: TimelineData['cards'][0]
}

function SortableTimelineCard({ id, card }: SortableTimelineCardProps) {
  const { setNodeRef, transform, transition } = useSortable({
    id,
    // Timeline cards are not draggable - only the mystery card can be dragged
    disabled: true,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <TimelineCardWrapper releaseYear={card.releaseYear}>
        <GameCard
          title={card.title}
          artistName={card.artistNames[0]}
          imageUrl={card.imageUrl}
        />
      </TimelineCardWrapper>
    </div>
  )
}
