import { ConvexError, v } from 'convex/values'
import { requireIdentity } from './lib/gameAccess'
import { preserveTrackForGames } from './lib/gameCards'
import {
  playlistSourceValidator,
  playlistStatusValidator,
  trackStatusValidator,
} from './lib/validators'
import { mutation, query } from './_generated/server'

/**
 * List all playlists owned by the current user
 * Includes processing status and track counts
 */
export const listMine = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id('playlists'),
      source: playlistSourceValidator,
      sourcePlaylistId: v.string(),
      name: v.string(),
      description: v.optional(v.string()),
      imageUrl: v.optional(v.string()),
      importedAt: v.number(),
      // Processing status
      status: playlistStatusValidator,
      totalTracks: v.number(),
      readyTracks: v.number(),
      unmatchedTracks: v.number(),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return []
    }

    const playlists = await ctx.db
      .query('playlists')
      .withIndex('by_ownerUserId_and_source_and_sourcePlaylistId', (q) =>
        q.eq('ownerUserId', identity.subject),
      )
      .collect()

    playlists.sort((a, b) => a._creationTime - b._creationTime)

    return playlists.map((p) => ({
      _id: p._id,
      source: p.source,
      sourcePlaylistId: p.sourcePlaylistId,
      name: p.name,
      description: p.description,
      imageUrl: p.imageUrl,
      importedAt: p.importedAt,
      status: p.status,
      totalTracks: p.totalTracks,
      readyTracks: p.readyTracks,
      unmatchedTracks: p.unmatchedTracks,
    }))
  },
})

/**
 * Get a specific playlist by ID with its tracks
 * Returns only 'ready' tracks by default for the playable view
 */
export const get = query({
  args: {
    playlistId: v.id('playlists'),
    includeAllTracks: v.optional(v.boolean()), // Include pending/unmatched for debugging
  },
  returns: v.union(
    v.object({
      _id: v.id('playlists'),
      source: playlistSourceValidator,
      name: v.string(),
      description: v.optional(v.string()),
      imageUrl: v.optional(v.string()),
      status: playlistStatusValidator,
      totalTracks: v.number(),
      readyTracks: v.number(),
      unmatchedTracks: v.number(),
      tracks: v.array(
        v.object({
          _id: v.id('playlistTracks'),
          position: v.number(),
          status: trackStatusValidator,
          title: v.string(),
          artistNames: v.array(v.string()),
          releaseYear: v.optional(v.number()),
          previewUrl: v.optional(v.string()),
          imageUrl: v.optional(v.string()),
          spotifyTrackId: v.optional(v.string()),
          unmatchedReason: v.optional(v.string()),
        }),
      ),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) {
      return null
    }

    const playlist = await ctx.db.get('playlists', args.playlistId)
    if (!playlist || playlist.ownerUserId !== identity.subject) {
      return null
    }

    // Get tracks in order
    const allTracks = await ctx.db
      .query('playlistTracks')
      .withIndex('by_playlistId_and_position', (q) =>
        q.eq('playlistId', args.playlistId),
      )
      .collect()

    // Filter to ready tracks unless includeAllTracks is true
    const tracks = args.includeAllTracks
      ? allTracks
      : allTracks.filter((t) => t.status === 'ready')

    return {
      _id: playlist._id,
      source: playlist.source,
      name: playlist.name,
      description: playlist.description,
      imageUrl: playlist.imageUrl,
      status: playlist.status,
      totalTracks: playlist.totalTracks,
      readyTracks: playlist.readyTracks,
      unmatchedTracks: playlist.unmatchedTracks,
      tracks: tracks.map((t) => ({
        _id: t._id,
        position: t.position,
        status: t.status,
        title: t.title,
        artistNames: t.artistNames,
        releaseYear: t.releaseYear,
        previewUrl: t.previewUrl,
        imageUrl: t.imageUrl,
        spotifyTrackId: t.spotifyTrackId,
        unmatchedReason: t.unmatchedReason,
      })),
    }
  },
})

/** Remove a track and close the gap in the playlist order. */
export const removeTrack = mutation({
  args: { trackId: v.id('playlistTracks') },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx)
    const track = await ctx.db.get('playlistTracks', args.trackId)
    if (!track) throw new ConvexError('Track not found')

    const playlist = await ctx.db.get('playlists', track.playlistId)
    if (!playlist || playlist.ownerUserId !== identity.subject) {
      throw new ConvexError('Not authorized')
    }

    await ctx.db.patch('playlists', playlist._id, {
      totalTracks: playlist.totalTracks - 1,
      readyTracks: playlist.readyTracks - (track.status === 'ready' ? 1 : 0),
      unmatchedTracks:
        playlist.unmatchedTracks - (track.status === 'unmatched' ? 1 : 0),
    })
    await preserveTrackForGames(ctx, track)
    await ctx.db.delete('playlistTracks', track._id)

    const remainingTracks = await ctx.db
      .query('playlistTracks')
      .withIndex('by_playlistId_and_position', (q) =>
        q.eq('playlistId', playlist._id),
      )
      .collect()
    for (const [position, remaining] of remainingTracks.entries()) {
      if (remaining.position !== position) {
        await ctx.db.patch('playlistTracks', remaining._id, { position })
      }
    }
    return null
  },
})
