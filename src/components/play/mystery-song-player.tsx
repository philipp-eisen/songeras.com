import { MusicNoteIcon } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { PreviewPlayer } from '@/components/preview-player'
import { getCurrentRoundSongPreviewQuery } from '@/lib/convex-queries'
import type { Id } from '../../../convex/_generated/dataModel'

export function MysterySongPlayer({ gameId }: { gameId: Id<'games'> }) {
  const { data: preview } = useQuery(getCurrentRoundSongPreviewQuery(gameId))

  return (
    <div className="space-y-3 rounded-2xl bg-gradient-to-br from-primary/5 to-primary/15 p-4">
      <div className="flex items-center gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/20">
          <MusicNoteIcon
            weight="duotone"
            className="size-7 animate-pulse text-primary"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-primary">Mystery Song</p>
          <p className="truncate text-sm text-muted-foreground">
            Listen and place it on your timeline
          </p>
        </div>
      </div>
      <PreviewPlayer
        previewUrl={preview?.previewUrl}
        appleMusicId={preview?.appleMusicId}
        autoPlay
      />
    </div>
  )
}
