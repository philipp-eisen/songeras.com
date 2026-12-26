import { CopyIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useOrigin } from '@/hooks/use-origin'
import { QrCode } from './qr-code'

const TILE_COLORS = [
  'var(--era-60)',
  'var(--era-70)',
  'var(--era-80)',
  'var(--era-90)',
  'var(--era-00)',
  'var(--era-20)',
]

/** The code of the game, in all forms that a friend can use. */
export function Invite({ joinCode }: { joinCode: string }) {
  const origin = useOrigin()
  const url = `${origin}/play/${joinCode}`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied')
    } catch {
      toast.error('Your browser blocked this. Share the code instead.')
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="font-display text-3xl">Invite your friends</h2>
      <div className="grid grid-cols-[auto_1fr] items-center gap-4 rounded-3xl bg-background-deep p-4 sm:gap-x-6 sm:p-5">
        <div className="size-28 rounded-2xl bg-white p-2.5 text-ink sm:row-span-3 sm:size-44 sm:p-3">
          {origin && <QrCode text={url} label="QR code to join the game" />}
        </div>
        <p className="text-lg font-bold leading-snug">
          Scan this, or enter the code at{' '}
          <span className="text-primary">
            {origin.replace(/^https?:\/\//, '')}
          </span>
        </p>
        <p
          aria-label={`Game code ${joinCode}`}
          className="flex gap-1.5 max-sm:col-span-2 max-sm:justify-center"
        >
          {[...joinCode].map((letter, index) => (
            <span
              key={index}
              aria-hidden
              className="flex h-14 w-11 items-center justify-center rounded-xl font-display text-3xl text-ink shadow-[0_4px_0_#17133a40]"
              style={{ backgroundColor: TILE_COLORS[index] }}
            >
              {letter}
            </span>
          ))}
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="max-sm:col-span-2 sm:justify-self-start"
          onClick={handleCopy}
        >
          <CopyIcon weight="fill" />
          Copy link
        </Button>
      </div>
    </section>
  )
}
