import { ArrowsClockwiseIcon } from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { buttonVariants } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { PlaylistData } from '@/components/playlists/playlist-item'

interface PlaylistFieldProps {
  playlists: Array<PlaylistData>
  value: PlaylistData['_id'] | null
  onChange: (playlistId: PlaylistData['_id'] | null) => void
}

export function PlaylistField({
  playlists,
  value,
  onChange,
}: PlaylistFieldProps) {
  const ready = playlists.filter((playlist) => playlist.status === 'ready')

  return (
    <fieldset className="space-y-2">
      <label className="text-sm font-medium" htmlFor="playlist-select">
        Select Playlist
      </label>
      {ready.length === 0 ? (
        <NoReadyPlaylists playlists={playlists} />
      ) : (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger className="w-full" id="playlist-select">
            <SelectValue>
              {ready.find((playlist) => playlist._id === value)?.name ??
                'Choose a playlist...'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {ready.map((playlist) => (
              <SelectItem key={playlist._id} value={playlist._id}>
                {playlist.name} ({playlist.readyTracks} playable tracks)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </fieldset>
  )
}

function NoReadyPlaylists({ playlists }: { playlists: Array<PlaylistData> }) {
  const processingCount = playlists.filter(
    ({ status }) => status === 'processing' || status === 'importing',
  ).length

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        No playlists are ready yet.
      </p>
      {processingCount > 0 && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <ArrowsClockwiseIcon
            weight="duotone"
            className="size-4 animate-spin"
          />
          {processingCount} playlist{processingCount !== 1 && 's'} still
          processing...
        </p>
      )}
      <Link
        to="/playlists"
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        View Playlists
      </Link>
    </div>
  )
}
