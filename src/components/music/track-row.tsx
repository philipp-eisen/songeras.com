import { TrashIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose } from '@/components/ui/dialog'
import { getEraColor } from '@/lib/eras'
import { getErrorMessage } from '@/lib/errors'
import { api } from '../../../convex/_generated/api'
import { SongImage } from './song-image'
import type { FunctionReturnType } from 'convex/server'

type TrackData = NonNullable<
  FunctionReturnType<typeof api.playlists.get>
>['tracks'][number]

export function TrackRow({ track }: { track: TrackData }) {
  const removeTrack = useMutation(api.playlists.removeTrack)

  const handleRemove = () => {
    removeTrack({ trackId: track._id }).catch((error: unknown) =>
      toast.error(getErrorMessage(error, 'We could not remove the song')),
    )
  }

  return (
    <li className="flex items-center gap-3 py-2">
      <SongImage url={track.imageUrl} className="size-12 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{track.title}</p>
        <p className="truncate text-sm text-muted-foreground">
          {track.artistNames.join(', ')}
        </p>
      </div>
      {track.status === 'ready' && track.releaseYear ? (
        <span
          className="rounded-lg px-2 py-1 font-display"
          style={{ backgroundColor: getEraColor(track.releaseYear) }}
        >
          {track.releaseYear}
        </span>
      ) : (
        <span className="text-sm font-bold text-warning">
          {track.status === 'pending' ? 'Finding audio' : 'No audio'}
        </span>
      )}
      <Dialog
        title="Remove this song?"
        trigger={
          <button
            type="button"
            aria-label={`Remove ${track.title}`}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-destructive"
          >
            <TrashIcon weight="fill" className="size-5" />
          </button>
        }
      >
        <p className="mb-5 text-lg">
          “{track.title}” will not come up in new games.
        </p>
        <DialogClose
          render={<Button variant="destructive" onClick={handleRemove} />}
        >
          Remove
        </DialogClose>
      </Dialog>
    </li>
  )
}
