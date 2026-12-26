import { Vinyl } from '@/components/vinyl'

interface RecordSleeveProps {
  color: string
  imageUrl?: string
}

/** A square sleeve. Its record slides out when the parent choice is selected. */
export function RecordSleeve({ color, imageUrl }: RecordSleeveProps) {
  return (
    <div className="relative w-1/2 sm:w-3/4">
      <div className="absolute inset-y-[4%] right-0 w-[92%] transition-[translate] duration-300 ease-out group-hover:translate-x-1/5 group-has-checked:translate-x-1/3">
        <Vinyl labelColor={color} />
      </div>
      <div
        className="relative aspect-square overflow-hidden rounded-xl shadow-[3px_4px_0_#17133a40]"
        style={{ backgroundColor: color }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <SleeveArt />
        )}
      </div>
    </div>
  )
}

function SleeveArt() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-full text-ink">
      {[46, 34, 22, 10].map((radius) => (
        <circle
          key={radius}
          cx="100"
          cy="100"
          r={radius * 1.7}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          opacity="0.85"
        />
      ))}
    </svg>
  )
}
