import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { MYSTERY_CARD_ID } from '@/components/play/constants'
import { getErrorMessage } from '@/lib/errors'
import type {
  GameData,
  PlayerData,
  TimelineData,
} from '@/components/play/types'

const EXIT_ANIMATION_MS = 400

/** Who plays now, and what the current user may do. */
interface TurnState {
  activePlayer: PlayerData | undefined
  isActivePlayer: boolean
  myPlayer: PlayerData | undefined
  isHost: boolean
  activePlayerTimeline: TimelineData | undefined
}

interface DndState {
  /** Card IDs in the active timeline, with the mystery card if it is placed */
  items: Array<string>
  activeId: string | null
  /** The mystery card came from the stack in this drag */
  wasExternalDrag: boolean
}

interface PlayGameStore {
  game: GameData
  turn: TurnState
  dnd: DndState
  action: { loading: boolean; error: string | null }
  isExiting: boolean

  syncGame: (game: GameData, timelines: Array<TimelineData>) => void
  updateDnd: (change: Partial<DndState>) => void
  resetDnd: () => void
  /** Run a mutation. Returns false if it failed, and stores the error. */
  runAction: (action: () => Promise<unknown>) => Promise<boolean>
  playExitAnimation: () => Promise<void>
}

function getTurn(game: GameData, timelines: Array<TimelineData>): TurnState {
  const isHost = game.isCurrentUserHost
  const activePlayer = game.players.find(
    (player) => player.seatIndex === game.currentTurnSeatIndex,
  )
  return {
    activePlayer,
    isActivePlayer:
      activePlayer !== undefined &&
      (activePlayer.isCurrentUser || (activePlayer.kind === 'local' && isHost)),
    myPlayer: game.players.find((player) => player.isCurrentUser),
    isHost,
    activePlayerTimeline: timelines.find(
      (timeline) => timeline.playerId === activePlayer?._id,
    ),
  }
}

function getCardIds(turn: TurnState): Array<string> {
  return turn.activePlayerTimeline?.cards.map((card) => card._id) ?? []
}

function createDnd(game: GameData, turn: TurnState): DndState {
  const cardIds = getCardIds(turn)
  const placementIndex = game.currentRound?.placementIndex
  return {
    items:
      placementIndex === undefined
        ? cardIds
        : cardIds.toSpliced(placementIndex, 0, MYSTERY_CARD_ID),
    activeId: null,
    wasExternalDrag: false,
  }
}

/** Apply server changes to the cards, but keep the local mystery card position. */
function syncItems(
  items: Array<string>,
  game: GameData,
  turn: TurnState,
): Array<string> {
  const cardIds = getCardIds(turn)
  const localCardIds = items.filter((id) => id !== MYSTERY_CARD_ID)
  const cardsChanged = cardIds.join() !== localCardIds.join()
  const isPlaced = game.currentRound?.placementIndex !== undefined
  const localIndex = items.indexOf(MYSTERY_CARD_ID)

  if (isPlaced && localIndex === -1) return createDnd(game, turn).items
  if (!cardsChanged) return items
  return isPlaced ? cardIds.toSpliced(localIndex, 0, MYSTERY_CARD_ID) : cardIds
}

export function createPlayGameStore(
  initialGame: GameData,
  initialTimelines: Array<TimelineData>,
) {
  let pendingActions = 0
  const initialTurn = getTurn(initialGame, initialTimelines)

  return createStore<PlayGameStore>()((set, get) => ({
    game: initialGame,
    turn: initialTurn,
    dnd: createDnd(initialGame, initialTurn),
    action: { loading: false, error: null },
    isExiting: false,

    syncGame: (game, timelines) => {
      const previous = get()
      const turn = getTurn(game, timelines)
      const isNewRound =
        previous.game._id !== game._id ||
        previous.game.currentRound?.cardId !== game.currentRound?.cardId

      if (isNewRound) {
        set({
          game,
          turn,
          dnd: createDnd(game, turn),
          isExiting: false,
          action: { ...previous.action, error: null },
        })
      } else {
        const items = syncItems(previous.dnd.items, game, turn)
        set({ game, turn, dnd: { ...previous.dnd, items } })
      }
    },

    updateDnd: (change) => set(({ dnd }) => ({ dnd: { ...dnd, ...change } })),

    resetDnd: () => set(({ game, turn }) => ({ dnd: createDnd(game, turn) })),

    runAction: async (action) => {
      pendingActions += 1
      set({ action: { loading: true, error: null } })
      let error: string | null = null
      try {
        await action()
      } catch (err) {
        error = getErrorMessage(err, 'Action failed')
      }
      pendingActions -= 1
      set((state) => ({
        action: {
          loading: pendingActions > 0,
          error: error ?? state.action.error,
        },
        isExiting: error === null && state.isExiting,
      }))
      return error === null
    },

    playExitAnimation: async () => {
      set({ isExiting: true })
      await new Promise((resolve) => setTimeout(resolve, EXIT_ANIMATION_MS))
    },
  }))
}

export const PlayGameStoreContext = createContext<ReturnType<
  typeof createPlayGameStore
> | null>(null)

/** Get the store itself, to read the latest state in event handlers. */
export function usePlayGameStoreApi() {
  const store = useContext(PlayGameStoreContext)
  if (!store) throw new Error('PlayGameProvider is missing')
  return store
}

export function usePlayGameStore<T>(selector: (state: PlayGameStore) => T): T {
  return useStore(usePlayGameStoreApi(), selector)
}

export const useTurn = () => usePlayGameStore((state) => state.turn)
