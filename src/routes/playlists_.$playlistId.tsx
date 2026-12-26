import { Link, createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import { getPlaylistWithAllTracksQuery } from '@/lib/convex-queries'
import { requireAuth } from '@/lib/require-auth'
import { NoticeCard } from '@/components/notice-card'
import { buttonVariants } from '@/components/ui/button'
import { PlaylistHeader } from '@/components/playlists/playlist-header'
import { PlaylistStatusSummary } from '@/components/playlists/playlist-status-summary'
import { TrackList } from '@/components/playlists/track-list'
import type { Id } from '../../convex/_generated/dataModel'

export const Route = createFileRoute('/playlists_/$playlistId')({
  beforeLoad: requireAuth,
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(
      getPlaylistWithAllTracksQuery(params.playlistId as Id<'playlists'>),
    )
  },
  component: PlaylistDetailPage,
})

function PlaylistDetailPage() {
  const { playlistId } = Route.useParams()
  const { data: playlist } = useSuspenseQuery(
    getPlaylistWithAllTracksQuery(playlistId as Id<'playlists'>),
  )

  if (!playlist) {
    return (
      <section className="mx-auto max-w-4xl p-4 sm:p-6">
        <NoticeCard
          title="Playlist Not Found"
          description="This playlist doesn't exist or you don't have access to it."
        >
          <Link
            to="/playlists"
            className={buttonVariants({ variant: 'outline' })}
          >
            <ArrowLeftIcon weight="duotone" className="size-4" />
            Back to Playlists
          </Link>
        </NoticeCard>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PlaylistHeader name={playlist.name} />

      <PlaylistStatusSummary
        imageUrl={playlist.imageUrl}
        description={playlist.description}
        totalTracks={playlist.totalTracks}
        readyTracks={playlist.readyTracks}
        unmatchedTracks={playlist.unmatchedTracks}
        status={playlist.status}
      />

      <TrackList tracks={playlist.tracks} />
    </section>
  )
}
