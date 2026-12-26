import { CheckIcon, XIcon } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { Confetti } from './confetti'
import { MysteryCard } from './mystery-card'
import { CARD_SIZE, SongCard } from './song-card'
import type { RoundResult } from '@/lib/turn'

const FLIP_SECONDS = 0.6

/** The song in the chosen gap. It flips on the reveal, then jumps or shakes. */
export function PlacedCard({ result }: { result: RoundResult | null }) {
  const isWrong = result !== null && !result.isCorrect
  const Mark = isWrong ? XIcon : CheckIcon

  return (
    <div className="relative" style={{ perspective: 900 }}>
      {result?.isCorrect && <Confetti delay={FLIP_SECONDS} />}
      <motion.div
        className={`relative ${CARD_SIZE}`}
        style={{ transformStyle: 'preserve-3d' }}
        initial={{ rotateY: 0, x: 0, y: 0 }}
        animate={{
          rotateY: result ? 180 : 0,
          x: isWrong ? [0, -9, 9, -7, 7, -4, 4, 0] : 0,
          y: result?.isCorrect ? [0, -22, 0, -8, 0] : 0,
        }}
        transition={{
          rotateY: { duration: FLIP_SECONDS, ease: 'easeInOut' },
          default: { delay: FLIP_SECONDS, duration: 0.6 },
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <MysteryCard />
        </div>
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          {result && <SongCard card={result.card} />}
        </div>
      </motion.div>
      {result && (
        <motion.span
          className={`absolute -right-3 -top-3 z-10 flex size-10 items-center justify-center rounded-full ${isWrong ? 'bg-destructive text-white' : 'bg-success text-ink'}`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            delay: FLIP_SECONDS,
            type: 'spring',
            stiffness: 400,
            damping: 14,
          }}
        >
          <Mark weight="bold" className="size-6" />
        </motion.span>
      )}
    </div>
  )
}
