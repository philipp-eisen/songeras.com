import { motion } from 'motion/react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { isPlacementCorrect } from '../../../shared/game-rules'
import { GameCard } from './game-card'
import { RoundTimelineCard } from './round-timeline-card'
import { TimelineCardWrapper } from './timeline-card-wrapper'
import { TimelineDirectionLabel } from './timeline-direction-label'
import { TimelineRail } from './timeline-rail'

import type { ReactNode } from 'react'
import type { CardData, GameData, TimelineData } from './types'

export interface TimelineViewReadonlyProps {
  timeline: TimelineData
  game: GameData
  isActivePlayer: boolean
  /** Current round card data (passed from GameView to avoid extra queries) */
  currentCard?: CardData | null
  /** Card stack to render inside the card */
  cardStack?: ReactNode
  /** Whether the timeline is exiting (for animation) */
  isExiting?: boolean
}

export function TimelineViewReadonly({
  timeline,
  game,
  isActivePlayer,
  currentCard,
  cardStack,
  isExiting = false,
}: TimelineViewReadonlyProps) {
  const { currentRound, phase } = game

  // Get the placement index if we should show the round placeholder
  const placementIndex =
    isActivePlayer &&
    currentRound?.placementIndex !== undefined &&
    (phase === 'awaitingReveal' || phase === 'revealed')
      ? currentRound.placementIndex
      : undefined

  // The timeline does not contain the round card yet, so it is the placement context.
  const isCorrect =
    phase === 'revealed' &&
    currentCard &&
    currentRound?.placementIndex !== undefined
      ? isPlacementCorrect(
          timeline.cards,
          currentRound.placementIndex,
          currentCard.releaseYear,
        )
      : undefined

  const displayCards: Array<TimelineData['cards'][0] | 'round'> = [
    ...timeline.cards,
  ]
  if (placementIndex !== undefined) {
    displayCards.splice(placementIndex, 0, 'round')
  }

  return (
    <Card className={isActivePlayer ? 'border-2 border-primary' : ''}>
      <CardContent className="py-3">
        {/* Card stack inside the card - stays in place */}
        {cardStack && (
          <div className="mb-8 flex justify-center">{cardStack}</div>
        )}
        {/* Timeline row - animates on player change (exit only) */}
        <div className="overflow-hidden md:overflow-x-auto">
          <motion.div
            className={cn(
              'relative',
              // Mobile: vertical layout, cards centered
              'flex flex-col items-center gap-3 py-2',
              // Desktop: horizontal layout with bottom padding for year labels
              'md:flex-row md:items-start md:justify-center md:gap-2 md:min-w-full md:w-max md:pb-16 md:pt-4 md:px-2',
            )}
            initial={false}
            animate={isExiting ? { x: 300, opacity: 0 } : { x: 0, opacity: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            {/* Timeline rail */}
            <TimelineRail />

            <TimelineDirectionLabel direction="earlier" />

            {displayCards.length === 0 ? (
              <p className="text-sm text-muted-foreground">No cards yet</p>
            ) : (
              displayCards.map((card) =>
                card !== 'round' ? (
                  <TimelineCardWrapper
                    key={card._id}
                    releaseYear={card.releaseYear}
                  >
                    <GameCard
                      title={card.title}
                      artistName={card.artistNames[0]}
                      imageUrl={card.imageUrl}
                    />
                  </TimelineCardWrapper>
                ) : (
                  <TimelineCardWrapper
                    key={currentRound?.cardId}
                    releaseYear={currentCard?.releaseYear ?? 0}
                    isRevealed={phase === 'revealed'}
                    isCorrect={isCorrect}
                  >
                    <RoundTimelineCard
                      isRevealed={phase === 'revealed'}
                      isCorrect={isCorrect}
                      cardData={
                        currentCard
                          ? {
                              title: currentCard.title,
                              releaseYear: currentCard.releaseYear,
                              artistName: currentCard.artistNames[0],
                              imageUrl: currentCard.imageUrl,
                            }
                          : undefined
                      }
                    />
                  </TimelineCardWrapper>
                ),
              )
            )}

            <TimelineDirectionLabel direction="later" />
          </motion.div>
        </div>
      </CardContent>
    </Card>
  )
}
