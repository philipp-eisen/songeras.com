import { SealQuestionIcon } from '@phosphor-icons/react'
import { motion } from 'motion/react'

import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { ConfettiBurst } from './confetti-burst'
import { GameCard } from './game-card'
import type { CardData } from './types'

const FLIP_SECONDS = 0.6

interface RoundTimelineCardProps {
  /** The revealed card. The mystery side shows while it is null. */
  card: CardData | null
  /** The result of the placement, after the reveal */
  isCorrect?: boolean
}

/** The placed card. It flips on reveal, then shows confetti or shakes. */
export function RoundTimelineCard({ card, isCorrect }: RoundTimelineCardProps) {
  return (
    <div className="relative h-40 w-28 shrink-0" style={{ perspective: 1000 }}>
      {isCorrect && <ConfettiBurst delay={FLIP_SECONDS - 0.1} />}

      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
        // The active player mounts this card with the reveal, so it starts face down.
        initial={{ rotateY: 0, x: 0 }}
        animate={{
          rotateY: card ? 180 : 0,
          x: isCorrect === false ? [0, -8, 8, -6, 6, -4, 4, 0] : 0,
        }}
        transition={{
          rotateY: { duration: FLIP_SECONDS, ease: 'easeInOut' },
          x: { delay: FLIP_SECONDS, duration: 0.5, ease: 'easeInOut' },
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <MysteryCardFace />
        </div>
        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          {card && <RevealedCardFace card={card} isCorrect={isCorrect} />}
        </div>
      </motion.div>
    </div>
  )
}

function MysteryCardFace() {
  return (
    <Card
      size="sm"
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary to-primary/70 p-2"
    >
      <CardContent className="flex flex-col items-center justify-center gap-2 p-0">
        <SealQuestionIcon
          className="h-16 w-16 text-primary-foreground/90"
          weight="duotone"
        />
        <span className="text-xs font-medium text-primary-foreground/80">
          Mystery Card
        </span>
      </CardContent>
    </Card>
  )
}

function RevealedCardFace({
  card,
  isCorrect,
}: {
  card: CardData
  isCorrect?: boolean
}) {
  const color = isCorrect ? 'var(--success)' : 'var(--destructive)'

  return (
    <div className="relative h-full w-full">
      {isCorrect !== undefined && (
        <motion.div
          className={cn(
            'absolute -inset-1 rounded-2xl',
            isCorrect ? 'bg-success/20' : 'bg-destructive/20',
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.4, 0.8, 0.4], scale: [1, 1.02, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            boxShadow: `0 0 12px ${color}`,
          }}
        />
      )}
      <GameCard
        title={card.title}
        artistName={card.artistNames[0]}
        imageUrl={card.imageUrl}
        className={cn(
          'relative overflow-visible',
          isCorrect !== undefined &&
            'ring-2 ring-offset-1 ring-offset-background',
          isCorrect === true && 'ring-success',
          isCorrect === false && 'ring-destructive',
        )}
      />
    </div>
  )
}

/** Draggable mystery card for placement - used in the controls bar */
export function DraggableMysteryCard() {
  return (
    <Card
      size="sm"
      className={cn(
        'flex h-40 w-28 shrink-0 cursor-grab items-center justify-center',
        'bg-gradient-to-br from-primary to-primary/70',
        'ring-2 ring-primary/50 ring-offset-2 ring-offset-background',
        'shadow-lg shadow-primary/30',
        'transition-transform hover:scale-105 active:scale-95 active:cursor-grabbing',
      )}
    >
      <CardContent className="flex flex-col items-center justify-center gap-2 p-0">
        <SealQuestionIcon
          className="size-14 animate-pulse text-primary-foreground/90"
          weight="duotone"
        />
        <span className="text-xs font-medium text-primary-foreground/80">
          Drag to place
        </span>
      </CardContent>
    </Card>
  )
}
