import { describe, expect, it } from 'vitest'
import { createPlayGameStore } from '../src/stores/play-game-store'
import { MYSTERY_CARD_ID } from '../src/components/play/constants'
import { createGameData, createTimelines } from './game-fixtures'
import type { Id } from '../convex/_generated/dataModel'
import type { GameData, TimelineData } from '../src/components/play/types'

function setupStore() {
  const game = createGameData()
  const timelines = createTimelines(game)
  return { game, timelines, store: createPlayGameStore(game, timelines) }
}

describe('game state', () => {
  it('initializes derived state and cards before the first render', () => {
    const { store, game, timelines } = setupStore()
    expect(store.getState().turn.activePlayer).toBe(game.players[0])
    expect(store.getState().turn.isActivePlayer).toBe(true)
    expect(store.getState().turn.activePlayerTimeline).toBe(timelines[0])
    expect(store.getState().dnd.items).toEqual(['starting-card'])
  })

  it('isolates drag and animation state for each game', () => {
    const first = setupStore().store
    const second = setupStore().store
    first.getState().updateDnd({ items: [MYSTERY_CARD_ID] })
    void first.getState().playExitAnimation()
    expect(second.getState().dnd.items).toEqual(['starting-card'])
    expect(second.getState().isExiting).toBe(false)
  })

  it('resets the next round even when the active player stays the same', () => {
    const { store, game, timelines } = setupStore()
    store.getState().updateDnd({ items: [MYSTERY_CARD_ID, 'starting-card'] })
    store.getState().updateDnd({ activeId: MYSTERY_CARD_ID })
    void store.getState().playExitAnimation()
    if (!game.currentRound) throw new Error('Missing round')
    store.getState().syncGame(
      {
        ...game,
        currentRound: {
          ...game.currentRound,
          cardId: 'next-card' as Id<'gameCards'>,
        },
      },
      timelines,
    )
    expect(store.getState().dnd).toEqual({
      items: ['starting-card'],
      activeId: null,
      wasExternalDrag: false,
    })
    expect(store.getState().isExiting).toBe(false)
  })

  it('restores the saved placement after cancelling a drag', () => {
    const { game, timelines } = setupStore()
    if (!game.currentRound) throw new Error('Missing round')
    game.currentRound.placementIndex = 1
    const store = createPlayGameStore(game, timelines)
    store.getState().updateDnd({ items: [MYSTERY_CARD_ID, 'starting-card'] })
    store.getState().updateDnd({ activeId: MYSTERY_CARD_ID })
    store.getState().updateDnd({ wasExternalDrag: true })
    store.getState().resetDnd()
    expect(store.getState().dnd).toEqual({
      items: ['starting-card', MYSTERY_CARD_ID],
      activeId: null,
      wasExternalDrag: false,
    })
  })

  it('keeps loading true until all pending actions settle', async () => {
    const { store } = setupStore()
    let finishFirst = () => {}
    let finishSecond = () => {}
    const first = store.getState().runAction(
      () =>
        new Promise<void>((resolve) => {
          finishFirst = resolve
        }),
    )
    const second = store.getState().runAction(
      () =>
        new Promise<void>((resolve) => {
          finishSecond = resolve
        }),
    )
    finishFirst()
    await first
    expect(store.getState().action.loading).toBe(true)
    finishSecond()
    await second
    expect(store.getState().action.loading).toBe(false)
  })

  it('clears loading and exit animation after a failed round action', async () => {
    const { store } = setupStore()
    void store.getState().playExitAnimation()
    const succeeded = await store
      .getState()
      .runAction(() => Promise.reject(new Error('Connection lost')))
    expect(succeeded).toBe(false)
    expect(store.getState().isExiting).toBe(false)
    expect(store.getState().action).toEqual({
      loading: false,
      error: 'Connection lost',
    })
  })
})

describe('server updates during a round', () => {
  const placed = (game: GameData, placementIndex: number): GameData => {
    if (!game.currentRound) throw new Error('Missing round')
    return { ...game, currentRound: { ...game.currentRound, placementIndex } }
  }

  const withExtraCard = (timelines: Array<TimelineData>) => {
    const [timeline] = timelines
    const card = {
      ...timeline.cards[0],
      _id: 'extra-card' as Id<'gameCards'>,
      position: 1,
    }
    return [{ ...timeline, cards: [...timeline.cards, card] }]
  }

  it('shows the mystery card where the server placed it', () => {
    const { store, game, timelines } = setupStore()
    store.getState().syncGame(placed(game, 1), timelines)
    expect(store.getState().dnd.items).toEqual([
      'starting-card',
      MYSTERY_CARD_ID,
    ])
  })

  it('keeps a card that the player holds over the timeline', () => {
    const { store, game, timelines } = setupStore()
    store.getState().updateDnd({
      items: [MYSTERY_CARD_ID, 'starting-card'],
      activeId: MYSTERY_CARD_ID,
      wasExternalDrag: true,
    })
    store.getState().syncGame({ ...game }, timelines)
    expect(store.getState().dnd).toEqual({
      items: [MYSTERY_CARD_ID, 'starting-card'],
      activeId: MYSTERY_CARD_ID,
      wasExternalDrag: true,
    })
  })

  it('adds a new timeline card and keeps the placed mystery card', () => {
    const { store, game, timelines } = setupStore()
    store.getState().syncGame(placed(game, 0), timelines)
    store.getState().syncGame(placed(game, 0), withExtraCard(timelines))
    expect(store.getState().dnd.items).toEqual([
      MYSTERY_CARD_ID,
      'starting-card',
      'extra-card',
    ])
  })
})
