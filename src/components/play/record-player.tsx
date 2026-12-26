import { useDraggable } from '@dnd-kit/core'
import { PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { Vinyl } from '@/components/vinyl'
import { cn } from '@/lib/utils'
import type { SongStatus } from '@/hooks/use-song'

interface RecordPlayerProps {
  status: SongStatus
  progress: number
  onToggle: () => void
  /** The cover, after the reveal */
  imageUrl: string | undefined
  isRevealed: boolean
  canDrag: boolean
}

/** Plays the mystery song. The record is also the piece to place. */
export function RecordPlayer({
  status,
  progress,
  onToggle,
  imageUrl,
  isRevealed,
  canDrag,
}: RecordPlayerProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: 'record',
    disabled: !canDrag,
  })
  const isPlaying = status === 'playing'
  const ButtonIcon = isPlaying ? PauseIcon : PlayIcon

  return (
    <div
      className={cn(
        'relative shrink-0 transition-[width] sm:w-[clamp(9rem,30dvh,17rem)]',
        // On a phone, the answer needs the space.
        isRevealed ? 'w-[13dvh]' : 'w-[20dvh]',
      )}
    >
      <div
        className="rounded-full p-2"
        style={{
          background: `conic-gradient(var(--primary) ${progress * 360}deg, var(--background-deep) 0)`,
        }}
      >
        <div className="rounded-full bg-background-deep">
          <div
            ref={setNodeRef}
            {...listeners}
            data-testid="record"
            className={cn(
              'rounded-full transition-[scale]',
              canDrag && 'cursor-grab touch-none hover:scale-103',
              isDragging && 'invisible',
            )}
          >
            <Vinyl isSpinning={isPlaying} imageUrl={imageUrl}>
              {isRevealed ? null : '?'}
            </Vinyl>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onToggle}
        disabled={status === 'loading' || status === 'failed'}
        aria-label={isPlaying ? 'Pause the song' : 'Play the song'}
        className={cn(
          'absolute bottom-0 right-0 flex size-12 items-center justify-center rounded-full bg-white text-ink shadow-[0_4px_0_var(--secondary-edge)] outline-none transition-[translate,box-shadow] active:translate-y-1 active:shadow-none sm:size-14 focus-visible:ring-4 focus-visible:ring-foreground/70 disabled:opacity-50',
          status === 'blocked' && 'animate-bounce bg-primary',
        )}
      >
        <ButtonIcon weight="fill" className="size-7" />
      </button>
    </div>
  )
}
