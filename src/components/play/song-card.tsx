import { SongImage } from '@/components/music/song-image'
import { getEraColor } from '@/lib/eras'
import { cn } from '@/lib/utils'
import type { TimelineData } from './types'

/** The size of every card on a timeline. */
export const CARD_SIZE = 'h-44 w-28 shrink-0 rounded-2xl sm:h-48 sm:w-32'

interface SongCardProps {
  card: Pick<
    TimelineData['cards'][number],
    'title' | 'artistNames' | 'releaseYear' | 'imageUrl'
  >
  className?: string
}

/** A collected song, in the color of its decade. */
export function SongCard({ card, className }: SongCardProps) {
  return (
    <article
      title={`${card.title}, ${card.artistNames.join(', ')}`}
      className={cn(
        CARD_SIZE,
        'flex flex-col items-center p-2 text-center text-ink shadow-[0_5px_0_#17133a40]',
        className,
      )}
      style={{ backgroundColor: getEraColor(card.releaseYear) }}
    >
      <p className="font-display text-3xl leading-none">{card.releaseYear}</p>
      <SongImage
        url={card.imageUrl}
        className="my-1.5 size-18 shrink-0 rounded-xl bg-white/40 sm:size-21"
      />
      <h3 className="line-clamp-2 shrink-0 text-xs font-extrabold leading-tight">
        {card.title}
      </h3>
      <p className="w-full truncate text-xs">{card.artistNames[0]}</p>
    </article>
  )
}
