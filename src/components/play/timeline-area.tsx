import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useTimelineDnd } from '@/hooks/use-timeline-dnd'
import { getCurrentRoundCardQuery } from '@/lib/convex-queries'
import { usePlayGameStore } from '@/stores/play-game-store'
import { api } from '../../../convex/_generated/api'
import { MYSTERY_CARD_ID } from './constants'
import { MysteryCardStack } from './mystery-card-stack'
import { DraggableMysteryCard } from './round-timeline-card'
import { TimelineDropArea } from './timeline-drop-area'
import { TimelineViewReadonly } from './timeline-view-readonly'
import type { GameData, TimelineData } from './types'

interface TimelineAreaProps {
  game: GameData
  timeline: TimelineData
  /** The current user can place or move the mystery card */
  canPlace: boolean
}

/** The timeline of the active player, with the card stack to draw from. */
export function TimelineArea({ game, timeline, canPlace }: TimelineAreaProps) {
  const { data: roundCard } = useQuery(getCurrentRoundCardQuery(game._id))
  const { items, activeId } = usePlayGameStore((state) => state.dnd)
  const isExiting = usePlayGameStore((state) => state.isExiting)
  const isPlacing = usePlayGameStore((state) => state.action.loading)
  const runAction = usePlayGameStore((state) => state.runAction)
  const resetDnd = usePlayGameStore((state) => state.resetDnd)
  const placeCard = useMutation(api.turns.placeCard)

  const dndProps = useTimelineDnd(async (insertIndex) => {
    const isPlaced = await runAction(() =>
      placeCard({
        gameId: game._id,
        actingPlayerId: timeline.playerId,
        insertIndex,
      }),
    )
    if (!isPlaced) resetDnd()
  })

  const isDragging = activeId === MYSTERY_CARD_ID
  const canDraw = canPlace && !items.includes(MYSTERY_CARD_ID) && !isPlacing

  const cardStack = (
    <MysteryCardStack
      key={`${canDraw}-${game.currentRound?.cardId}`}
      cardsRemaining={game.deckRemaining}
      disabled={!canDraw}
    />
  )

  return (
    <DndContext {...dndProps}>
      {canPlace ? (
        <TimelineDropArea
          timeline={timeline}
          items={items}
          isDragging={isDragging}
          dragDisabled={isPlacing}
          cardStack={cardStack}
        />
      ) : (
        <TimelineViewReadonly
          timeline={timeline}
          round={game.currentRound}
          revealedCard={(game.phase === 'revealed' && roundCard) || null}
          cardStack={cardStack}
          isExiting={isExiting}
        />
      )}
      <DragOverlay dropAnimation={null}>
        {isDragging && <DraggableMysteryCard />}
      </DragOverlay>
    </DndContext>
  )
}
