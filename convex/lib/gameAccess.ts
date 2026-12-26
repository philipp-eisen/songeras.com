import { ConvexError } from 'convex/values'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'

export async function requireIdentity(ctx: Pick<QueryCtx, 'auth'>) {
  const identity = await ctx.auth.getUserIdentity()
  if (!identity) throw new ConvexError('Not authenticated')
  return identity
}

export async function requireGame(ctx: QueryCtx, gameId: Id<'games'>) {
  const game = await ctx.db.get('games', gameId)
  if (!game) throw new ConvexError('Game not found')
  return game
}

/** Load a game that the caller hosts and that has not started yet. */
export async function requireHostedLobby(
  ctx: QueryCtx,
  gameId: Id<'games'>,
  action: string,
) {
  const identity = await requireIdentity(ctx)
  const game = await requireGame(ctx, gameId)
  if (game.hostUserId !== identity.subject) {
    throw new ConvexError(`Only the host can ${action}`)
  }
  if (game.phase !== 'lobby') throw new ConvexError('Game has already started')
  return game
}

/** List the players of a game in turn order. */
export function listPlayers(ctx: QueryCtx, gameId: Id<'games'>) {
  return ctx.db
    .query('gamePlayers')
    .withIndex('by_gameId_and_seatIndex', (q) => q.eq('gameId', gameId))
    .collect()
}

export function findUserSeat(
  ctx: QueryCtx,
  gameId: Id<'games'>,
  userId: string,
) {
  return ctx.db
    .query('gamePlayers')
    .withIndex('by_gameId_and_userId', (q) =>
      q.eq('gameId', gameId).eq('userId', userId),
    )
    .unique()
}

export function isSeatOf(
  player: Pick<Doc<'gamePlayers'>, 'kind' | 'userId'>,
  userId: string,
) {
  return player.kind === 'user' && player.userId === userId
}

/** Return the game if the caller hosts it or plays in it. */
export async function getAccessibleGame(ctx: QueryCtx, gameId: Id<'games'>) {
  const identity = await ctx.auth.getUserIdentity()
  if (!identity) return null

  const game = await ctx.db.get('games', gameId)
  if (!game) return null
  if (game.hostUserId === identity.subject) return { identity, game }

  const seat = await findUserSeat(ctx, gameId, identity.subject)
  return seat ? { identity, game } : null
}

export async function verifyCanActForPlayer(
  ctx: Pick<QueryCtx, 'auth'>,
  game: Doc<'games'>,
  player: Doc<'gamePlayers'>,
): Promise<void> {
  const identity = await requireIdentity(ctx)
  if (player.gameId !== game._id) {
    throw new ConvexError('Player does not belong to this game')
  }

  if (player.kind === 'user') {
    if (player.userId !== identity.subject) {
      throw new ConvexError('You cannot act for this player')
    }
  } else if (game.hostUserId !== identity.subject) {
    throw new ConvexError('Only the host can act for local players')
  }
}
