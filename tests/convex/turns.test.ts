import { expect, it } from 'vitest'
import { api } from '../../convex/_generated/api'
import { setupGame } from './setup'
import type { Id } from '../../convex/_generated/dataModel'

type Game = Awaited<ReturnType<typeof setupGame>>

/** Give each player one 1990 card and make the round card from 2000. */
async function setupRound(options: { winCondition?: number } = {}) {
  const setup = await setupGame()
  const { t, gameId, game } = setup
  await t.run(async (ctx) => {
    const round = (await ctx.db.get('games', gameId))?.currentRound
    if (!round) throw new Error('Missing round')
    for (const player of game.players) {
      const entry = await ctx.db
        .query('timelineEntries')
        .withIndex('by_playerId_and_position', (q) =>
          q.eq('playerId', player._id),
        )
        .unique()
      if (!entry) throw new Error('Missing starting card')
      await ctx.db.patch('gameCards', entry.cardId, { releaseYear: 1990 })
    }
    await ctx.db.patch('gameCards', round.cardId, { releaseYear: 2000 })
    await ctx.db.patch('games', gameId, options)
  })
  const [hostSeat, guestSeat] = game.players.map((player) => player._id)
  return { ...setup, hostSeat, guestSeat }
}

async function playRound(
  { host, gameId }: Game,
  actingPlayerId: Id<'gamePlayers'>,
  insertIndex: number,
) {
  await host.mutation(api.turns.placeCard, {
    gameId,
    actingPlayerId,
    insertIndex,
  })
  await host.mutation(api.turns.revealCard, { gameId, actingPlayerId })
  return host.mutation(api.turns.resolveRound, { gameId, actingPlayerId })
}

const years = async ({ host, gameId }: Game) =>
  (await host.query(api.timelines.getAllTimelines, { gameId }))?.map(
    (timeline) => timeline.cards.map((card) => card.releaseYear),
  )

const tokens = async ({ host, gameId }: Game) =>
  (await host.query(api.games.get, { gameId }))?.players.map(
    (player) => player.tokenBalance,
  )

it('gives the card and the token back to a bettor who was right', async () => {
  const round = await setupRound()
  await round.guest.mutation(api.turns.placeBet, {
    gameId: round.gameId,
    actingPlayerId: round.guestSeat,
    slotIndex: 1,
  })
  expect(await tokens(round)).toEqual([2, 1])
  expect(await playRound(round, round.hostSeat, 0)).toEqual({
    placementCorrect: false,
    cardWentTo: 'bettor',
    winningBettorId: round.guestSeat,
  })
  expect(await years(round)).toEqual([[1990], [1990, 2000]])
  expect(await tokens(round)).toEqual([2, 2])
})

it('keeps the bet of a bettor if the placement was right', async () => {
  const round = await setupRound()
  await round.guest.mutation(api.turns.placeBet, {
    gameId: round.gameId,
    actingPlayerId: round.guestSeat,
    slotIndex: 1,
  })
  expect(await playRound(round, round.hostSeat, 1)).toEqual({
    placementCorrect: true,
    cardWentTo: 'activePlayer',
  })
  expect(await years(round)).toEqual([[1990, 2000], [1990]])
  expect(await tokens(round)).toEqual([2, 1])
})

it('discards the card if nobody was right', async () => {
  const round = await setupRound()
  expect(await playRound(round, round.hostSeat, 0)).toEqual({
    placementCorrect: false,
    cardWentTo: 'discard',
  })
  expect(await years(round)).toEqual([[1990], [1990]])
  expect(
    await round.host.query(api.games.get, { gameId: round.gameId }),
  ).toMatchObject({ phase: 'awaitingPlacement', currentTurnSeatIndex: 1 })
})

it('ends the game when a player has enough cards', async () => {
  const round = await setupRound({ winCondition: 2 })
  expect(await playRound(round, round.hostSeat, 1)).toMatchObject({
    winnerId: round.hostSeat,
  })
  expect(
    await round.host.query(api.games.get, { gameId: round.gameId }),
  ).toMatchObject({ phase: 'finished', winnerId: round.hostSeat })
})

it.each(['resolve', 'skip'])(
  'ends the game without a winner on %s when the deck is empty',
  async (action) => {
    const round = await setupRound()
    const { t, host, gameId, hostSeat } = round
    await t.run(async (ctx) => {
      const deck = await ctx.db
        .query('gameCards')
        .withIndex('by_gameId_and_state_and_deckOrder', (q) =>
          q.eq('gameId', gameId).eq('state', 'deck'),
        )
        .collect()
      for (const card of deck) await ctx.db.delete('gameCards', card._id)
    })
    if (action === 'skip') {
      await host.mutation(api.turns.skipRound, {
        gameId,
        actingPlayerId: hostSeat,
      })
    } else {
      await playRound(round, hostSeat, 0)
    }
    const game = await host.query(api.games.get, { gameId })
    expect(game?.phase).toBe('finished')
    expect(game?.winnerId).toBeUndefined()
  },
)

it('buys a card for 3 coins, puts it in the correct slot, and can win', async () => {
  const round = await setupRound({ winCondition: 2 })
  const { t, host, gameId, hostSeat } = round
  const trade = () =>
    host.mutation(api.turns.tradeTokensForCard, {
      gameId,
      actingPlayerId: hostSeat,
    })
  await expect(trade()).rejects.toThrow('Need 3 coins')
  await t.run(async (ctx) => {
    await ctx.db.patch('gamePlayers', hostSeat, { tokenBalance: 4 })
    const nextCard = await ctx.db
      .query('gameCards')
      .withIndex('by_gameId_and_state_and_deckOrder', (q) =>
        q.eq('gameId', gameId).eq('state', 'deck').eq('deckOrder', 0),
      )
      .unique()
    if (!nextCard) throw new Error('Missing card')
    await ctx.db.patch('gameCards', nextCard._id, { releaseYear: 1980 })
  })
  expect(await trade()).toMatchObject({ insertedAt: 0 })
  expect(await years(round)).toEqual([[1980, 1990], [1990]])
  expect(await host.query(api.games.get, { gameId })).toMatchObject({
    phase: 'finished',
    winnerId: hostSeat,
    players: [{ tokenBalance: 1 }, { tokenBalance: 2 }],
  })
})

it('does not sell a card after a bet, because the slots would move', async () => {
  const round = await setupRound()
  const { t, host, guest, gameId, hostSeat, guestSeat } = round
  await t.run((ctx) =>
    ctx.db.patch('gamePlayers', hostSeat, { tokenBalance: 3 }),
  )
  await guest.mutation(api.turns.placeBet, {
    gameId,
    actingPlayerId: guestSeat,
    slotIndex: 0,
  })
  await expect(
    host.mutation(api.turns.tradeTokensForCard, {
      gameId,
      actingPlayerId: hostSeat,
    }),
  ).rejects.toThrow('after a bet')
  expect(await years(round)).toEqual([[1990], [1990]])
})

it('closes the gap in the turn order when a player leaves', async () => {
  const { host, playlistId } = await setupGame()
  const { gameId } = await host.mutation(api.games.create, {
    playlistId,
    mode: 'hostOnly',
    playerNames: ['A', 'B', 'C'],
  })
  const lobby = await host.query(api.games.get, { gameId })
  if (!lobby) throw new Error('Missing game')
  await host.mutation(api.games.removeLocalPlayer, {
    playerId: lobby.players[1]._id,
  })
  await host.mutation(api.games.addLocalPlayer, { gameId, displayName: 'D' })
  const game = await host.query(api.games.get, { gameId })
  expect(
    game?.players.map(({ displayName, seatIndex, isHostSeat }) => ({
      displayName,
      seatIndex,
      isHostSeat,
    })),
  ).toEqual([
    { displayName: 'A', seatIndex: 0, isHostSeat: true },
    { displayName: 'C', seatIndex: 1, isHostSeat: false },
    { displayName: 'D', seatIndex: 2, isHostSeat: false },
  ])
})
