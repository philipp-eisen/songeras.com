import { useDraggable } from '@dnd-kit/core'
import { HandGrabbingIcon, PauseIcon, PlayIcon } from '@phosphor-icons/react'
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
              'relative rounded-full',
              canDrag && 'animate-drag-me cursor-grab touch-none',
              isDragging && 'invisible animate-none',
            )}
          >
            <Vinyl isSpinning={isPlaying} imageUrl={imageUrl}>
              {isRevealed ? null : '?'}
            </Vinyl>
            {canDrag && <DragHint />}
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

/** Shows that the record is a piece to move, not only a player. */
function DragHint() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-[3%] flex -translate-x-1/2 -rotate-6 items-center gap-1.5 whitespace-nowrap rounded-full bg-white py-1 pl-2 pr-3 font-display text-base text-ink shadow-[0_4px_0_#17133a40] sm:text-xl"
    >
      <HandGrabbingIcon weight="fill" className="size-6 sm:size-7" />
      Drag me
    </span>
  )
}
