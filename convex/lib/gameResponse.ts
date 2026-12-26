import { v } from 'convex/values'
import { isSeatOf, listPlayers } from './gameAccess'
import {
  gameModeValidator,
  gamePhaseValidator,
  playerKindValidator,
} from './validators'
import type { Infer } from 'convex/values'
import type { Doc } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'

export const gameResponseValidator = v.object({
  _id: v.id('games'),
  hostUserId: v.string(),
  isCurrentUserHost: v.boolean(),
  joinCode: v.string(),
  mode: gameModeValidator,
  playlistId: v.id('playlists'),
  playlistName: v.optional(v.string()),
  useTokens: v.boolean(),
  startingTokens: v.number(),
  maxTokens: v.number(),
  winCondition: v.number(),
  phase: gamePhaseValidator,
  currentTurnSeatIndex: v.number(),
  winnerId: v.optional(v.id('gamePlayers')),
  createdAt: v.number(),
  startedAt: v.optional(v.number()),
  finishedAt: v.optional(v.number()),
  // In turn order.
  players: v.array(
    v.object({
      _id: v.id('gamePlayers'),
      seatIndex: v.number(),
      displayName: v.string(),
      kind: playerKindValidator,
      userId: v.optional(v.string()),
      tokenBalance: v.number(),
      isHostSeat: v.boolean(),
      isCurrentUser: v.boolean(),
    }),
  ),
  currentRound: v.optional(
    v.object({
      cardId: v.id('gameCards'),
      activePlayerId: v.id('gamePlayers'),
      placementIndex: v.optional(v.number()),
      bets: v.array(
        v.object({
          bettorPlayerId: v.id('gamePlayers'),
          slotIndex: v.number(),
        }),
      ),
      tokenClaimers: v.array(v.id('gamePlayers')),
    }),
  ),
  deckRemaining: v.number(),
})

/** Describe a game for one user. Returns null if the user is not part of it. */
export async function buildGameResponse(
  ctx: QueryCtx,
  game: Doc<'games'>,
  userId: string,
): Promise<Infer<typeof gameResponseValidator> | null> {
  const players = await listPlayers(ctx, game._id)
  const isHost = game.hostUserId === userId
  if (!isHost && !players.some((player) => isSeatOf(player, userId))) {
    return null
  }

  const playlist = await ctx.db.get('playlists', game.playlistId)
  const deck = await ctx.db
    .query('gameCards')
    .withIndex('by_gameId_and_state_and_deckOrder', (q) =>
      q.eq('gameId', game._id).eq('state', 'deck'),
    )
    .collect()

  const { _creationTime, currentRound, ...details } = game
  return {
    ...details,
    isCurrentUserHost: isHost,
    playlistName: playlist?.name,
    players: players.map(
      ({ _creationTime: _joinedAt, gameId: _gameId, ...player }) => ({
        ...player,
        isCurrentUser: isSeatOf(player, userId),
      }),
    ),
    currentRound: currentRound && {
      ...currentRound,
      bets: currentRound.bets.map(({ bettorPlayerId, slotIndex }) => ({
        bettorPlayerId,
        slotIndex,
      })),
    },
    deckRemaining: deck.length,
  }
}
