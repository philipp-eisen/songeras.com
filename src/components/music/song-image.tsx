import { Vinyl } from '@/components/vinyl'
import { cn } from '@/lib/utils'

interface SongImageProps {
  url?: string
  className?: string
}

/** A cover, or a record if there is no cover. */
export function SongImage({ url, className }: SongImageProps) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden bg-muted',
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <Vinyl className="w-4/5" />
      )}
    </span>
  )
}
