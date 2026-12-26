import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { GoogleLogoIcon } from '@phosphor-icons/react'
import { ImportForm } from '@/components/music/import-form'
import { PlaylistRow } from '@/components/music/playlist-row'
import { Notice } from '@/components/notice'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/hooks/use-current-user'
import { listMyPlaylistsQuery } from '@/lib/convex-queries'
import { signInWithGoogle } from '@/lib/sign-in'

export const Route = createFileRoute('/playlists')({
  loader: async ({ context }) => {
    if (context.isAuthenticated) {
      await context.queryClient.ensureQueryData(listMyPlaylistsQuery())
    }
  },
  component: PlaylistsPage,
})

function PlaylistsPage() {
  const { isAuthenticated } = Route.useRouteContext()
  const { isGuest } = useCurrentUser()

  return (
    <Page className="gap-6">
      {isAuthenticated && !isGuest ? (
        <Library />
      ) : (
        <Notice
          title="Play your own music"
          description="Sign in, and paste a link to a public Spotify playlist. We keep it for your next games."
        >
          <Button size="lg" onClick={signInWithGoogle}>
            <GoogleLogoIcon weight="bold" className="size-6" />
            Sign in with Google
          </Button>
        </Notice>
      )}
    </Page>
  )
}

function Library() {
  const { data: playlists } = useSuspenseQuery(listMyPlaylistsQuery())

  return (
    <>
      <div>
        <h1 className="font-display text-4xl">My music</h1>
        <p className="text-lg font-bold">
          Paste a link to a public Spotify playlist to play with it.
        </p>
      </div>
      <ImportForm />
      <ul className="space-y-3">
        {playlists.map((playlist) => (
          <PlaylistRow key={playlist._id} playlist={playlist} />
        ))}
      </ul>
    </>
  )
}
