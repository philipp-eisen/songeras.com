import { CrownIcon } from '@phosphor-icons/react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PlayerToken } from '@/components/player-token'
import { buttonVariants } from '@/components/ui/button'
import { getAllTimelinesQuery } from '@/lib/convex-queries'
import { Confetti } from './confetti'
import { GameBar } from './game-bar'
import { SongCard } from './song-card'
import type { GameData } from './types'

export function Results({ game }: { game: GameData }) {
  const { data: timelines } = useSuspenseQuery(getAllTimelinesQuery(game._id))
  const winner = game.players.find(({ _id }) => _id === game.winnerId)
  const ranking = (timelines ?? []).toSorted(
    (a, b) => b.cards.length - a.cards.length,
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <GameBar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-8 px-4 pb-10">
        <div className="flex flex-col items-center gap-4 text-center">
          {winner && (
            <div className="relative mt-8 animate-pop-in">
              <Confetti count={60} spread={380} />
              <CrownIcon
                weight="fill"
                className="absolute -top-14 left-1/2 size-20 -translate-x-1/2 text-primary"
              />
              <PlayerToken
                name={winner.displayName}
                seatIndex={winner.seatIndex}
                className="size-32 text-7xl"
              />
            </div>
          )}
          <h1 className="font-display text-6xl leading-none sm:text-7xl">
            {winner ? `${winner.displayName} wins!` : 'No more songs!'}
          </h1>
          {!winner && (
            <p className="text-lg font-bold">
              The deck is empty, and nobody has {game.winCondition} cards.
            </p>
          )}
          <Link to="/new" className={buttonVariants({ size: 'lg' })}>
            Play again
          </Link>
        </div>

        <ol className="w-full space-y-4">
          {ranking.map(({ playerId, displayName, seatIndex, cards }) => (
            <li key={playerId} className="rounded-3xl bg-background-deep p-4">
              <h2 className="mb-3 flex items-center gap-3 font-display text-2xl">
                <PlayerToken name={displayName} seatIndex={seatIndex} />
                <span className="min-w-0 flex-1 truncate">{displayName}</span>
                <span>
                  {cards.length} {cards.length === 1 ? 'card' : 'cards'}
                </span>
              </h2>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {cards.map((card) => (
                  <SongCard key={card._id} card={card} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      </main>
    </div>
  )
}
