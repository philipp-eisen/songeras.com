import { createFileRoute } from '@tanstack/react-router'
import { AppLogo } from '@/components/app-logo'
import { CreateGameCard } from '@/components/home/create-game-card'
import { JoinGameCard } from '@/components/home/join-game-card'
import { SignInCard } from '@/components/home/sign-in-card'
import { useCurrentUser } from '@/hooks/use-current-user'
import { listMyPlaylistsQuery } from '@/lib/convex-queries'

export const Route = createFileRoute('/')({
  loader: async ({ context }) => {
    if (context.isAuthenticated) {
      await context.queryClient.ensureQueryData(listMyPlaylistsQuery())
    }
  },
  component: HomePage,
})

function HomePage() {
  const { user, isGuest, isPending } = useCurrentUser()

  if (isPending) {
    return (
      <section className="flex items-center justify-center p-8">
        <p className="text-muted-foreground">Loading...</p>
      </section>
    )
  }

  return (
    <section className="flex min-h-[80vh] flex-col items-center justify-center p-4">
      <header className="mb-8 text-center">
        <div className="mb-4 flex items-center justify-center gap-3">
          <AppLogo size={48} className="text-primary" />
          <h1 className="text-4xl font-bold">Song Eras</h1>
        </div>
        <p className="text-lg text-muted-foreground">When was it released?</p>
      </header>

      <div className="grid w-full max-w-2xl gap-6">
        <JoinGameCard />
        {user && !isGuest ? (
          <CreateGameCard />
        ) : (
          <SignInCard isGuest={isGuest} />
        )}
      </div>
    </section>
  )
}
