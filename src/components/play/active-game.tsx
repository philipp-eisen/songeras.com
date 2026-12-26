import { useSuspenseQuery } from '@tanstack/react-query'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getAllTimelinesQuery } from '@/lib/convex-queries'
import { PlayGameProvider } from '@/stores/play-game-provider'
import { useTurn } from '@/stores/play-game-store'
import { BetControls } from './bet-controls'
import { GameHeader } from './game-header'
import { GameStickyFooter } from './game-sticky-footer'
import { MysterySongPlayer } from './mystery-song-player'
import { PlayerStatusBar } from './player-status-bar'
import { TimelineArea } from './timeline-area'
import type { GameData, TimelineData } from './types'

const NO_TIMELINES: Array<TimelineData> = []

export function ActiveGame({ game }: { game: GameData }) {
  const { data } = useSuspenseQuery(getAllTimelinesQuery(game._id))
  const timelines = data ?? NO_TIMELINES

  return (
    <PlayGameProvider key={game._id} game={game} timelines={timelines}>
      <div className="flex h-full flex-col">
        <ScrollArea className="flex-1">
          <div className="space-y-4 p-4 pb-0">
            <GameHeader game={game} />
            <MysterySongPlayer gameId={game._id} />
            <PlayerStatusBar game={game} timelines={timelines} />
            <RoundControls game={game} />
          </div>
        </ScrollArea>
        <GameStickyFooter game={game} />
      </div>
    </PlayGameProvider>
  )
}

function RoundControls({ game }: { game: GameData }) {
  const { isActivePlayer, activePlayerTimeline, myPlayer } = useTurn()
  const isBeforeReveal =
    game.phase === 'awaitingPlacement' || game.phase === 'awaitingReveal'
  const canBet =
    isBeforeReveal &&
    !isActivePlayer &&
    game.useTokens &&
    myPlayer !== undefined &&
    myPlayer.tokenBalance >= 1

  return (
    <>
      {activePlayerTimeline && (
        <TimelineArea
          game={game}
          timeline={activePlayerTimeline}
          canPlace={isActivePlayer && isBeforeReveal}
        />
      )}
      {canBet && (
        <BetControls
          key={game.currentRound?.cardId}
          game={game}
          bettor={myPlayer}
        />
      )}
    </>
  )
}
