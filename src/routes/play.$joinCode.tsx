import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { NoticeCard } from '@/components/notice-card'
import { ActiveGame } from '@/components/play/active-game'
import { FinishedView } from '@/components/play/finished-view'
import { GameHeader } from '@/components/play/game-header'
import { LobbyView } from '@/components/play/lobby-view'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { useAutoJoin } from '@/hooks/use-auto-join'
import { getGameByJoinCodeQuery } from '@/lib/convex-queries'

export const Route = createFileRoute('/play/$joinCode')({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(
      getGameByJoinCodeQuery(params.joinCode),
    )
  },
  component: GameRoute,
})

function GameRoute() {
  const { joinCode } = Route.useParams()
  return <GamePage key={joinCode} joinCode={joinCode} />
}

function GamePage({ joinCode }: { joinCode: string }) {
  const { data: game } = useSuspenseQuery(getGameByJoinCodeQuery(joinCode))
  const { isJoining, error } = useAutoJoin(joinCode, game !== null)

  if (!game) {
    return isJoining ? <JoiningCard /> : <GameUnavailableCard error={error} />
  }

  if (game.phase !== 'lobby' && game.phase !== 'finished') {
    return <ActiveGame game={game} />
  }

  return (
    <div className="space-y-4 p-4">
      <GameHeader game={game} />
      {game.phase === 'lobby' ? (
        <LobbyView game={game} />
      ) : (
        <FinishedView game={game} />
      )}
    </div>
  )
}

function JoiningCard() {
  return (
    <div className="flex items-center justify-center p-8">
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8">
          <Spinner className="size-8" />
          <p className="text-muted-foreground">Joining game...</p>
        </CardContent>
      </Card>
    </div>
  )
}

function GameUnavailableCard({ error }: { error: string | null }) {
  return (
    <div className="p-4">
      <NoticeCard
        title={error ? 'Unable to Join Game' : 'Game Not Found'}
        description={
          error ?? "This game doesn't exist or you don't have access."
        }
      >
        <Link to="/" className={buttonVariants({ variant: 'outline' })}>
          Go Home
        </Link>
      </NoticeCard>
    </div>
  )
}
