import { Link } from '@tanstack/react-router'
import { buttonVariants } from '@/components/ui/button'
import { SongImage } from './song-image'
import type { FunctionReturnType } from 'convex/server'
import type { api } from '../../../convex/_generated/api'

type PlaylistData = FunctionReturnType<typeof api.playlists.listMine>[number]

export function PlaylistRow({ playlist }: { playlist: PlaylistData }) {
  return (
    <li className="flex items-center gap-4 rounded-3xl bg-card p-3 text-card-foreground">
      <SongImage url={playlist.imageUrl} className="size-16 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <Link
          to="/playlists/$playlistId"
          params={{ playlistId: playlist._id }}
          className="block truncate font-display text-xl hover:underline"
        >
          {playlist.name}
        </Link>
        <PlaylistStatus playlist={playlist} />
      </div>
      {playlist.status === 'ready' && (
        <Link
          to="/new"
          search={{ playlist: playlist._id }}
          className={buttonVariants({ size: 'sm', className: 'mr-1' })}
        >
          Play
        </Link>
      )}
    </li>
  )
}

function PlaylistStatus({ playlist }: { playlist: PlaylistData }) {
  const { status, totalTracks, readyTracks, unmatchedTracks } = playlist

  if (status === 'failed') {
    return (
      <p className="font-bold text-destructive">
        This did not work. Add the playlist again.
      </p>
    )
  }
  if (status === 'ready') {
    return (
      <p className="font-bold text-muted-foreground">
        {readyTracks} songs
        {unmatchedTracks > 0 && `, ${unmatchedTracks} without audio`}
      </p>
    )
  }
  const done = readyTracks + unmatchedTracks
  return (
    <div className="flex items-center gap-3 font-bold text-muted-foreground">
      <progress
        value={done}
        max={totalTracks || 1}
        aria-label="Songs with audio"
        className="h-3 min-w-0 flex-1 appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-success"
      />
      <span className="shrink-0 tabular-nums">
        Finding audio {done}/{totalTracks}
      </span>
    </div>
  )
}
