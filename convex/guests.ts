import { v } from 'convex/values'
import { internalMutation } from './_generated/server'
import { findImportedPlaylist } from './lib/playlistTracks'

/** Give the games, seats and playlists of a guest to the account of a sign-in. */
export const moveToAccount = internalMutation({
  args: { guestUserId: v.string(), accountUserId: v.string() },
  returns: v.null(),
  handler: async (ctx, { guestUserId, accountUserId }) => {
    const games = await ctx.db
      .query('games')
      .withIndex('by_hostUserId', (q) => q.eq('hostUserId', guestUserId))
      .collect()
    for (const game of games) {
      await ctx.db.patch('games', game._id, { hostUserId: accountUserId })
    }

    const seats = await ctx.db
      .query('gamePlayers')
      .withIndex('by_userId', (q) => q.eq('userId', guestUserId))
      .collect()
    for (const seat of seats) {
      // A user can have only one seat in a game.
      const ownSeat = await ctx.db
        .query('gamePlayers')
        .withIndex('by_gameId_and_userId', (q) =>
          q.eq('gameId', seat.gameId).eq('userId', accountUserId),
        )
        .first()
      if (!ownSeat) {
        await ctx.db.patch('gamePlayers', seat._id, { userId: accountUserId })
      }
    }

    const playlists = await ctx.db
      .query('playlists')
      .withIndex('by_ownerUserId_and_source_and_sourcePlaylistId', (q) =>
        q.eq('ownerUserId', guestUserId),
      )
      .collect()
    for (const playlist of playlists) {
      const moved = { ...playlist, ownerUserId: accountUserId }
      if (!(await findImportedPlaylist(ctx, moved))) {
        await ctx.db.patch('playlists', playlist._id, {
          ownerUserId: accountUserId,
        })
      }
    }
    return null
  },
})
