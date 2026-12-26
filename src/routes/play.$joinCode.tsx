import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { JoinScreen } from '@/components/play/join-screen'
import { Lobby } from '@/components/play/lobby'
import { Results } from '@/components/play/results'
import { Table } from '@/components/play/table'
import { getGameByJoinCodeQuery } from '@/lib/convex-queries'

export const Route = createFileRoute('/play/$joinCode')({
  loader: async ({ context, params }) => {
    // Without a session, the client never sends this query.
    if (!context.isAuthenticated) return
    await context.queryClient.ensureQueryData(
      getGameByJoinCodeQuery(params.joinCode),
    )
  },
  component: GamePage,
})

function GamePage() {
  const { joinCode } = Route.useParams()
  const { isAuthenticated } = Route.useRouteContext()
  return isAuthenticated ? (
    <Game joinCode={joinCode} />
  ) : (
    <JoinScreen joinCode={joinCode} />
  )
}

function Game({ joinCode }: { joinCode: string }) {
  const { data: game } = useSuspenseQuery(getGameByJoinCodeQuery(joinCode))

  // The backend shows a game only to its players.
  if (!game) return <JoinScreen joinCode={joinCode} />

  switch (game.phase) {
    case 'lobby':
      return <Lobby game={game} />
    case 'finished':
      return <Results game={game} />
    case 'awaitingPlacement':
    case 'awaitingReveal':
    case 'revealed':
      return <Table key={game._id} game={game} />
  }
}
