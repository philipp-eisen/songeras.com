import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

interface VinylProps {
  isSpinning?: boolean
  /** Any CSS color */
  labelColor?: string
  imageUrl?: string
  /** Text in the middle, such as "?" */
  children?: ReactNode
  className?: string
}

/** A record. It fills the width of its parent. */
export function Vinyl({
  isSpinning = false,
  labelColor = 'var(--primary)',
  imageUrl,
  children,
  className,
}: VinylProps) {
  return (
    <div
      className={cn(
        '@container relative aspect-square w-full rounded-full',
        className,
      )}
    >
      <div
        className={cn(
          'absolute inset-0 animate-record rounded-full',
          !isSpinning && '[animation-play-state:paused]',
        )}
        style={{
          background: `
            conic-gradient(from 20deg, #fff0 0 8%, #ffffff30 13%, #fff0 18% 50%, #ffffff30 63%, #fff0 68%),
            repeating-radial-gradient(circle, #17133a 0 1.4cqw, #28235a 1.4cqw 2.2cqw)`,
        }}
      >
        <div
          className="absolute inset-[29%] flex items-center justify-center overflow-hidden rounded-full font-display text-[22cqw] leading-none text-ink"
          style={{ backgroundColor: labelColor }}
        >
          {imageUrl ? (
            <img src={imageUrl} alt="" className="size-full object-cover" />
          ) : (
            children
          )}
        </div>
      </div>
      {!children && (
        <div className="absolute inset-[47.5%] rounded-full bg-background" />
      )}
    </div>
  )
}
