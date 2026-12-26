import { getEraColor } from '@/lib/eras'
import type { CardData } from './types'

interface SongAnswerProps {
  card: CardData
  appleMusicId: string | undefined
}

/** The year, title and artist of the song, after the reveal. */
export function SongAnswer({ card, appleMusicId }: SongAnswerProps) {
  const { title, artistNames, releaseYear } = card

  return (
    <p className="my-1 flex items-center gap-3 text-left text-lg sm:my-2 leading-tight max-sm:justify-center">
      <span
        className="shrink-0 rounded-xl px-3 py-1 font-display text-4xl leading-none text-ink"
        style={{ backgroundColor: getEraColor(releaseYear) }}
      >
        {releaseYear}
      </span>
      <span>
        {appleMusicId ? (
          <a
            href={`https://music.apple.com/song/${appleMusicId}`}
            target="_blank"
            rel="noreferrer"
            title="Listen on Apple Music"
            className="font-extrabold underline decoration-2 underline-offset-3"
          >
            {title}
          </a>
        ) : (
          <strong>{title}</strong>
        )}
        <br />
        {artistNames.join(', ')}
      </span>
    </p>
  )
}
