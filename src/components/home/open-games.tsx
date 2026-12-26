import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { listMyGamesQuery } from '@/lib/convex-queries'

const MAX_GAMES = 3

/** Games that the user can go back to. */
export function OpenGames() {
  const { data: games = [] } = useQuery(listMyGamesQuery())
  const openGames = games
    .filter(({ phase }) => phase !== 'finished')
    .slice(0, MAX_GAMES)
  if (openGames.length === 0) return null

  return (
    <section className="w-full space-y-2">
      <h2 className="font-display text-xl">Jump back in</h2>
      <ul className="space-y-2">
        {openGames.map((game) => (
          <li key={game._id}>
            <Link
              to="/play/$joinCode"
              params={{ joinCode: game.joinCode }}
              className="flex items-center justify-between gap-3 rounded-2xl bg-background-deep px-4 py-3 font-bold hover:bg-background-edge"
            >
              <span className="truncate">
                {game.playlistName ?? 'Song Eras'}
              </span>
              <span className="shrink-0 text-foreground/80">
                {game.phase === 'lobby' ? 'In the lobby' : 'Playing'} ·{' '}
                {game.playerCount}{' '}
                {game.playerCount === 1 ? 'player' : 'players'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
