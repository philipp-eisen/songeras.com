import { findCorrectInsertionIndex } from '../../shared/game-rules'
import type { Infer } from 'convex/values'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import type { currentRoundValidator } from './validators'

type Game = Doc<'games'>
type GameCard = Doc<'gameCards'>
type Player = Doc<'gamePlayers'>

export function createRound(
  cardId: Id<'gameCards'>,
  activePlayerId: Id<'gamePlayers'>,
): Infer<typeof currentRoundValidator> {
  return { cardId, activePlayerId, bets: [], tokenClaimers: [] }
}

function listTimelineEntries(ctx: QueryCtx, playerId: Id<'gamePlayers'>) {
  return ctx.db
    .query('timelineEntries')
    .withIndex('by_playerId_and_position', (q) => q.eq('playerId', playerId))
    .collect()
}

/** Get the cards on a player's timeline, from left to right. */
export async function getTimelineCards(
  ctx: QueryCtx,
  playerId: Id<'gamePlayers'>,
): Promise<Array<GameCard>> {
  const entries = await listTimelineEntries(ctx, playerId)
  const cards = await Promise.all(
    entries.map((entry) => ctx.db.get('gameCards', entry.cardId)),
  )
  return cards.filter((card) => card !== null)
}

/** Put a card on a player's timeline. Without an index, it goes where it belongs. */
export async function addToTimeline(
  ctx: MutationCtx,
  player: Player,
  card: GameCard,
  index?: number,
): Promise<{ insertIndex: number; timelineLength: number }> {
  const insertIndex =
    index ??
    findCorrectInsertionIndex(
      await getTimelineCards(ctx, player._id),
      card.releaseYear,
    )

  const entries = await listTimelineEntries(ctx, player._id)
  for (const entry of entries) {
    if (entry.position >= insertIndex) {
      await ctx.db.patch('timelineEntries', entry._id, {
        position: entry.position + 1,
      })
    }
  }
  await ctx.db.insert('timelineEntries', {
    gameId: player.gameId,
    playerId: player._id,
    cardId: card._id,
    position: insertIndex,
  })
  await ctx.db.patch('gameCards', card._id, {
    state: 'timeline',
    ownerPlayerId: player._id,
    deckOrder: undefined,
  })

  return { insertIndex, timelineLength: entries.length + 1 }
}

export async function changeTokens(
  ctx: MutationCtx,
  player: Player,
  change: number,
) {
  await ctx.db.patch('gamePlayers', player._id, {
    tokenBalance: player.tokenBalance + change,
  })
}

/** Get the top card of the deck. */
export async function getNextCard(
  ctx: QueryCtx,
  gameId: Id<'games'>,
): Promise<GameCard | null> {
  const nextCard = await ctx.db
    .query('gameCards')
    .withIndex('by_gameId_and_state_and_deckOrder', (q) =>
      q.eq('gameId', gameId).eq('state', 'deck').gt('deckOrder', undefined),
    )
    .first()

  // Legacy cards without an order come after all ordered cards.
  return (
    nextCard ??
    ctx.db
      .query('gameCards')
      .withIndex('by_gameId_and_state_and_deckOrder', (q) =>
        q.eq('gameId', gameId).eq('state', 'deck').eq('deckOrder', undefined),
      )
      .first()
  )
}

export async function finishGame(
  ctx: MutationCtx,
  game: Game,
  winnerId?: Id<'gamePlayers'>,
) {
  await ctx.db.patch('games', game._id, {
    phase: 'finished',
    currentRound: undefined,
    winnerId,
    finishedAt: Date.now(),
  })
}

/** Draw a card for the player. The game ends if the deck is empty. */
export async function startRound(ctx: MutationCtx, game: Game, player: Player) {
  const card = await getNextCard(ctx, game._id)
  if (!card) {
    await finishGame(ctx, game)
    return
  }

  await ctx.db.patch('gameCards', card._id, {
    state: 'inRound',
    deckOrder: undefined,
  })
  await ctx.db.patch('games', game._id, {
    phase: 'awaitingPlacement',
    currentTurnSeatIndex: player.seatIndex,
    currentRound: createRound(card._id, player._id),
  })
}
