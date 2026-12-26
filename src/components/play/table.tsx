import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ErrorText } from '@/components/error-text'
import { useRound } from '@/hooks/use-round'
import { useSong } from '@/hooks/use-song'
import {
  getAllTimelinesQuery,
  getCurrentRoundCardQuery,
  getCurrentRoundSongPreviewQuery,
} from '@/lib/convex-queries'
import { getGuide, getRoundResult, getTurn } from '@/lib/turn'
import { GameBar } from './game-bar'
import { MysteryCard } from './mystery-card'
import { RecordPlayer } from './record-player'
import { RoundActions } from './round-actions'
import { Scoreboard } from './scoreboard'
import { SongAnswer } from './song-answer'
import { Timeline } from './timeline'
import type { CollisionDetection, Modifier } from '@dnd-kit/core'
import type { Turn } from '@/lib/turn'
import type { GameData, TimelineData } from './types'

/** Above this distance from the gaps, a drop does not count. */
const DROP_MARGIN = 80

/** Find the gap that is nearest to the pointer on the horizontal line. */
const findGap: CollisionDetection = ({
  pointerCoordinates,
  droppableContainers,
  droppableRects,
}) => {
  if (!pointerCoordinates) return []
  const { x, y } = pointerCoordinates
  return droppableContainers
    .flatMap((droppableContainer) => {
      const { id } = droppableContainer
      const rect = droppableRects.get(id)
      if (!rect || y < rect.top - DROP_MARGIN) return []
      const value = Math.max(rect.left - x, x - rect.right, 0)
      return [{ id, data: { droppableContainer, value } }]
    })
    .sort((a, b) => a.data.value - b.data.value)
}

/** Hold the card in its center. */
const centerOnPointer: Modifier = ({
  transform,
  activatorEvent,
  activeNodeRect,
  overlayNodeRect,
}) => {
  if (!activeNodeRect || !overlayNodeRect || !activatorEvent) return transform
  const point =
    'touches' in activatorEvent
      ? (activatorEvent as TouchEvent).touches[0]
      : (activatorEvent as MouseEvent)
  return {
    ...transform,
    x:
      transform.x +
      point.clientX -
      activeNodeRect.left -
      overlayNodeRect.width / 2,
    y:
      transform.y +
      point.clientY -
      activeNodeRect.top -
      overlayNodeRect.height / 2,
  }
}

export function Table({ game }: { game: GameData }) {
  const { data: timelines } = useSuspenseQuery(getAllTimelinesQuery(game._id))
  const turn = timelines && getTurn(game, timelines)
  if (!turn) return null
  return <Round game={game} timelines={timelines} turn={turn} />
}

interface RoundProps {
  game: GameData
  timelines: Array<TimelineData>
  turn: Turn
}

function Round({ game, timelines, turn }: RoundProps) {
  const { data: preview } = useQuery(getCurrentRoundSongPreviewQuery(game._id))
  const { data: card } = useQuery(getCurrentRoundCardQuery(game._id))
  const song = useSong(preview?.previewUrl)
  const round = useRound(game, turn)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 8 },
    }),
  )

  const { activePlayer, timeline, bettor, canPlace } = turn
  const { placedSlot } = round
  const result =
    game.phase === 'revealed' && card
      ? getRoundResult(game, timeline, card)
      : null
  const guide = getGuide(game, turn, result)

  const chooseGap = canPlace
    ? round.place
    : bettor && ((slot: number) => round.bet(bettor, slot))

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={findGap}
      onDragEnd={({ over }) => {
        const slot: unknown = over?.data.current?.slot
        if (canPlace && typeof slot === 'number' && slot !== placedSlot) {
          void round.place(slot)
        }
      }}
    >
      <div className="flex h-dvh flex-col overflow-hidden">
        <GameBar>
          <Scoreboard game={game} timelines={timelines} />
        </GameBar>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center gap-3 px-3 py-2 text-center sm:flex-row sm:gap-10 sm:text-left">
            <RecordPlayer
              status={song.status}
              progress={song.progress}
              onToggle={song.toggle}
              imageUrl={result?.card.imageUrl}
              isRevealed={result !== null}
              canDrag={canPlace && placedSlot === undefined}
            />
            <div className="flex w-full max-w-md flex-col gap-3 sm:gap-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${game.currentRound?.cardId} ${game.phase} ${result !== null}`}
                  role="status"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <h1 className="text-balance font-display text-4xl leading-tight sm:text-5xl">
                    {guide.title}
                  </h1>
                  {result && (
                    <SongAnswer
                      card={result.card}
                      appleMusicId={preview?.appleMusicId}
                    />
                  )}
                  <p className="mt-1 text-lg font-bold leading-snug">
                    {song.status === 'blocked' && !result
                      ? 'Tap play to hear the song.'
                      : guide.hint}
                  </p>
                </motion.div>
              </AnimatePresence>
              {song.status === 'failed' && (
                <ErrorText>
                  This song does not play. Skip it or guess.
                </ErrorText>
              )}
              <ErrorText>{round.error}</ErrorText>
              <RoundActions phase={game.phase} turn={turn} round={round} />
            </div>
          </div>
        </main>

        <Timeline
          game={game}
          timeline={timeline}
          placedSlot={placedSlot}
          result={result}
          canMove={canPlace}
          gapLabel={canPlace ? 'Place the song' : 'Bet'}
          onChooseGap={chooseGap}
        />
      </div>
      <DragOverlay dropAnimation={null} modifiers={[centerOnPointer]}>
        <MysteryCard className="rotate-3 cursor-grabbing" />
      </DragOverlay>
      <span className="sr-only">{activePlayer.displayName} plays now.</span>
    </DndContext>
  )
}
