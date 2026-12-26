import { Vinyl } from '@/components/vinyl'
import { cn } from '@/lib/utils'
import { CARD_SIZE } from './song-card'

/** The song of this round, before the reveal. */
export function MysteryCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        CARD_SIZE,
        'flex flex-col items-center justify-center gap-2 bg-white p-3 text-ink shadow-[0_5px_0_#17133a40]',
        className,
      )}
    >
      <Vinyl isSpinning>?</Vinyl>
      <p className="font-display text-xl leading-none">When?</p>
    </div>
  )
}
