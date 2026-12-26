import { cn } from '@/lib/utils'

const COLORS = [
  'var(--era-70)',
  'var(--era-80)',
  'var(--era-90)',
  'var(--era-00)',
  'var(--era-60)',
  'var(--era-20)',
  'var(--era-10)',
  'var(--era-50)',
]

interface PlayerTokenProps {
  name: string
  seatIndex: number
  className?: string
}

/** The round game piece of a player. */
export function PlayerToken({ name, seatIndex, className }: PlayerTokenProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full font-display text-lg leading-none text-ink shadow-[inset_0_-3px_0_#17133a33]',
        className,
      )}
      style={{ backgroundColor: COLORS[seatIndex % COLORS.length] }}
    >
      {Array.from(name)[0]?.toUpperCase()}
    </span>
  )
}
