import { Link } from '@tanstack/react-router'
import {
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  MusicNotesIcon,
  WarningIcon,
  XCircleIcon,
} from '@phosphor-icons/react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import type { ReactNode } from 'react'
import type { FunctionReturnType } from 'convex/server'
import type { api } from '../../../convex/_generated/api'

export type PlaylistData = FunctionReturnType<
  typeof api.playlists.listMine
>[number]

const spinner = (
  <ArrowsClockwiseIcon weight="duotone" className="size-3 animate-spin" />
)

const STATUS_LABELS: Record<PlaylistData['status'], string> = {
  importing: 'Importing',
  processing: 'Matching',
  ready: 'Ready',
  failed: 'Failed',
}

const STATUS_ICONS: Record<PlaylistData['status'], ReactNode> = {
  importing: spinner,
  processing: spinner,
  ready: <CheckCircleIcon weight="duotone" className="size-3 text-primary" />,
  failed: <XCircleIcon weight="duotone" className="size-3" />,
}

interface PlaylistItemProps {
  playlist: PlaylistData
}

export function PlaylistItem({ playlist }: PlaylistItemProps) {
  const { status, totalTracks, readyTracks, unmatchedTracks } = playlist
  const processedCount = readyTracks + unmatchedTracks
  const pendingCount = Math.max(0, totalTracks - processedCount)

  return (
    <li>
      <Link
        to="/playlists/$playlistId"
        params={{ playlistId: playlist._id }}
        className="block"
      >
        <Card className="transition-colors hover:bg-accent/50">
          <CardContent className="p-3">
            <div className="flex items-start gap-2">
              {playlist.imageUrl ? (
                <img
                  src={playlist.imageUrl}
                  alt=""
                  className="size-12 shrink-0 rounded-md object-cover"
                />
              ) : (
                <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted">
                  <MusicNotesIcon
                    weight="duotone"
                    className="size-6 text-muted-foreground"
                  />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{playlist.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {totalTracks} tracks
                </p>
              </div>

              <Badge
                variant={status === 'failed' ? 'destructive' : 'outline'}
                className="shrink-0 gap-1"
              >
                {STATUS_ICONS[status]}
                {STATUS_LABELS[status]}
              </Badge>
            </div>

            {status === 'importing' && totalTracks > 0 && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Importing tracks…</span>
                  <span className="tabular-nums">
                    {processedCount}/{totalTracks}
                  </span>
                </div>
                <Progress
                  value={(processedCount / totalTracks) * 100}
                  className="**:data-[slot=progress-track]:h-2 **:data-[slot=progress-track]:rounded-md"
                />
              </div>
            )}

            {(status === 'processing' || status === 'ready') && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {(status === 'processing' || readyTracks > 0) && (
                  <Badge variant="outline" className="gap-1 text-primary">
                    <CheckCircleIcon weight="duotone" className="size-3" />
                    {readyTracks} playable
                  </Badge>
                )}
                {unmatchedTracks > 0 && (
                  <Badge variant="outline" className="gap-1 text-warning">
                    <WarningIcon weight="duotone" className="size-3" />
                    {unmatchedTracks} unmatched
                  </Badge>
                )}
                {status === 'processing' && (
                  <Badge
                    variant="outline"
                    className="gap-1 text-muted-foreground"
                  >
                    {spinner}
                    {pendingCount} remaining
                  </Badge>
                )}
              </div>
            )}

            {status === 'failed' && (
              <Alert variant="destructive" className="mt-2">
                <XCircleIcon weight="duotone" />
                <AlertTitle>Import failed</AlertTitle>
                <AlertDescription>
                  Try importing the playlist again. If it keeps failing, double
                  check the playlist URL/ID.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </Link>
    </li>
  )
}
