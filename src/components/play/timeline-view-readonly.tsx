import { isPlacementCorrect } from '../../../shared/game-rules'
import { GameCard } from './game-card'
import { RoundTimelineCard } from './round-timeline-card'
import { TimelineBoard } from './timeline-board'
import { TimelineCardWrapper } from './timeline-card-wrapper'
import type { ReactNode } from 'react'
import type { CardData, GameData, TimelineData } from './types'

interface TimelineViewReadonlyProps {
  timeline: TimelineData
  round: GameData['currentRound']
  /** The round card, after the reveal */
  revealedCard: CardData | null
  cardStack: ReactNode
  isExiting: boolean
}

export function TimelineViewReadonly({
  timeline,
  round,
  revealedCard,
  cardStack,
  isExiting,
}: TimelineViewReadonlyProps) {
  const cards = timeline.cards.map((card) => (
    <TimelineCardWrapper key={card._id} releaseYear={card.releaseYear}>
      <GameCard
        title={card.title}
        artistName={card.artistNames[0]}
        imageUrl={card.imageUrl}
      />
    </TimelineCardWrapper>
  ))

  if (round?.placementIndex !== undefined) {
    // The timeline does not contain the round card yet.
    const isCorrect =
      revealedCard === null
        ? undefined
        : isPlacementCorrect(
            timeline.cards,
            round.placementIndex,
            revealedCard.releaseYear,
          )
    cards.splice(
      round.placementIndex,
      0,
      <TimelineCardWrapper
        key={round.cardId}
        releaseYear={revealedCard?.releaseYear}
        isCorrect={isCorrect}
      >
        <RoundTimelineCard card={revealedCard} isCorrect={isCorrect} />
      </TimelineCardWrapper>,
    )
  }

  return (
    <TimelineBoard
      cardStack={cardStack}
      initial={false}
      animate={isExiting ? { x: 300, opacity: 0 } : { x: 0, opacity: 1 }}
    >
      {cards}
    </TimelineBoard>
  )
}
