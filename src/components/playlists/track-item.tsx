import { useState } from 'react'
import { useMutation } from 'convex/react'
import {
  CheckCircleIcon,
  ClockIcon,
  MusicNotesIcon,
  SpotifyLogoIcon,
  TrashIcon,
  XCircleIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { getErrorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { api } from '../../../convex/_generated/api'
import type { Icon } from '@phosphor-icons/react'
import type { FunctionReturnType } from 'convex/server'

export type TrackData = NonNullable<
  FunctionReturnType<typeof api.playlists.get>
>['tracks'][number]

const TRACK_STATUS: Record<
  TrackData['status'],
  { label: string; icon: Icon; color: string }
> = {
  ready: { label: 'Matched', icon: CheckCircleIcon, color: 'text-primary' },
  pending: {
    label: 'Pending',
    icon: ClockIcon,
    color: 'text-muted-foreground',
  },
  unmatched: { label: 'Unmatched', icon: XCircleIcon, color: 'text-warning' },
}

interface TrackItemProps {
  track: TrackData
}

export function TrackItem({ track }: TrackItemProps) {
  const [isRemoving, setIsRemoving] = useState(false)
  const removeTrack = useMutation(api.playlists.removeTrack)

  const handleRemove = async () => {
    setIsRemoving(true)
    try {
      await removeTrack({ trackId: track._id })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not remove the track'))
      setIsRemoving(false)
    }
  }

  const { label, icon: StatusIcon, color } = TRACK_STATUS[track.status]

  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted-foreground sm:w-8">
        {track.position + 1}
      </span>

      {track.imageUrl ? (
        <img
          src={track.imageUrl}
          alt=""
          className="size-10 shrink-0 rounded object-cover"
        />
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded bg-muted">
          <MusicNotesIcon
            weight="duotone"
            className="size-5 text-muted-foreground"
          />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{track.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {track.artistNames.join(', ')}
        </p>
      </div>

      {/* Release year (if available) - hide on mobile */}
      {track.releaseYear && (
        <span className="hidden shrink-0 text-sm tabular-nums text-muted-foreground sm:block">
          {track.releaseYear}
        </span>
      )}

      <Badge
        variant="outline"
        className={cn('hidden shrink-0 gap-1 sm:flex', color)}
      >
        <StatusIcon weight="duotone" className="size-3" />
        <span className="hidden md:inline">{label}</span>
      </Badge>
      <StatusIcon
        weight="duotone"
        className={cn('size-5 sm:hidden', color)}
        aria-label={label}
      />

      {track.spotifyTrackId && (
        <a
          href={`https://open.spotify.com/track/${track.spotifyTrackId}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in Spotify"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon' }),
            'hidden shrink-0 sm:flex',
          )}
        >
          <SpotifyLogoIcon weight="duotone" className="size-4" />
        </a>
      )}

      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-destructive"
              disabled={isRemoving}
              aria-label={`Remove ${track.title}`}
            />
          }
        >
          <TrashIcon weight="duotone" className="size-4" />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove track?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{track.title}" by{' '}
              {track.artistNames.join(', ')} from this playlist? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemove} variant="destructive">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}
