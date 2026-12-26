import { cn } from '@/lib/utils'

const ERAS = [
  { letter: 'E', color: 'var(--era-60)' },
  { letter: 'r', color: 'var(--era-80)' },
  { letter: 'a', color: 'var(--era-90)' },
  { letter: 's', color: 'var(--era-20)' },
]

/** The logo. The letters of "Eras" have the colors of four decades. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      aria-label="Song Eras"
      role="img"
      className={cn('whitespace-nowrap font-display leading-none', className)}
    >
      Song{' '}
      {ERAS.map(({ letter, color }) => (
        <span key={letter} style={{ color }}>
          {letter}
        </span>
      ))}
    </span>
  )
}
