import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { SongImage } from '@/components/music/song-image'
import { TrackRow } from '@/components/music/track-row'
import { Notice } from '@/components/notice'
import { Page } from '@/components/page'
import { buttonVariants } from '@/components/ui/button'
import { getPlaylistWithAllTracksQuery } from '@/lib/convex-queries'
import { requireAuth } from '@/lib/require-auth'
import type { Id } from '../../convex/_generated/dataModel'

export const Route = createFileRoute('/playlists_/$playlistId')({
  beforeLoad: requireAuth,
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(
      getPlaylistWithAllTracksQuery(params.playlistId as Id<'playlists'>),
    )
  },
  component: PlaylistPage,
})

function PlaylistPage() {
  const { playlistId } = Route.useParams()
  const { data: playlist } = useSuspenseQuery(
    getPlaylistWithAllTracksQuery(playlistId as Id<'playlists'>),
  )

  if (!playlist) {
    return (
      <Page>
        <Notice title="This playlist is gone">
          <Link to="/playlists" className={buttonVariants()}>
            My music
          </Link>
        </Notice>
      </Page>
    )
  }

  return (
    <Page className="gap-6">
      <div className="flex flex-wrap items-center gap-5">
        <SongImage url={playlist.imageUrl} className="size-28 rounded-3xl" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-4xl leading-tight">
            {playlist.name}
          </h1>
          <p className="text-lg font-bold">{playlist.readyTracks} songs</p>
        </div>
        {playlist.status === 'ready' && (
          <Link
            to="/new"
            search={{ playlist: playlist._id }}
            className={buttonVariants({ size: 'lg' })}
          >
            Play
          </Link>
        )}
      </div>
      <ul className="divide-y rounded-3xl bg-card px-4 py-2 text-card-foreground">
        {playlist.tracks.map((track) => (
          <TrackRow key={track._id} track={track} />
        ))}
      </ul>
    </Page>
  )
}
