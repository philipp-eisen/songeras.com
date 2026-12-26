import { v } from 'convex/values'
import { preserveTrackForGames } from './gameCards'
import { playlistSourceValidator } from './validators'
import type { Infer } from 'convex/values'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'

export const playlistImportValidator = v.object({
  ownerUserId: v.string(),
  source: playlistSourceValidator,
  sourcePlaylistId: v.string(),
  name: v.string(),
  description: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
  tracks: v.array(
    v.object({
      position: v.number(),
      title: v.string(),
      artistNames: v.array(v.string()),
      releaseYear: v.optional(v.number()),
      imageUrl: v.optional(v.string()),
      spotifyTrackId: v.optional(v.string()),
      isrc: v.optional(v.string()),
      // For music that is ready immediately
      appleMusicId: v.optional(v.string()),
      previewUrl: v.optional(v.string()),
    }),
  ),
})

export function findImportedPlaylist(
  ctx: MutationCtx,
  {
    ownerUserId,
    source,
    sourcePlaylistId,
  }: Pick<
    Infer<typeof playlistImportValidator>,
    'ownerUserId' | 'source' | 'sourcePlaylistId'
  >,
) {
  return ctx.db
    .query('playlists')
    .withIndex('by_ownerUserId_and_source_and_sourcePlaylistId', (q) =>
      q
        .eq('ownerUserId', ownerUserId)
        .eq('source', source)
        .eq('sourcePlaylistId', sourcePlaylistId),
    )
    .unique()
}

/**
 * Save a playlist and replace all its tracks.
 * Tracks without Apple Music data start as 'pending'.
 */
export async function savePlaylist(
  ctx: MutationCtx,
  { tracks, ...playlist }: Infer<typeof playlistImportValidator>,
): Promise<Id<'playlists'>> {
  const existing = await findImportedPlaylist(ctx, playlist)
  if (existing) {
    const oldTracks = await ctx.db
      .query('playlistTracks')
      .withIndex('by_playlistId_and_position', (q) =>
        q.eq('playlistId', existing._id),
      )
      .collect()
    for (const track of oldTracks) {
      await preserveTrackForGames(ctx, track)
      await ctx.db.delete('playlistTracks', track._id)
    }
  }

  const imported = tracks.map((track) => {
    const isReady =
      playlist.source === 'appleMusic' ||
      Boolean(
        track.appleMusicId &&
        track.previewUrl &&
        track.releaseYear !== undefined,
      )
    return { ...track, status: isReady ? 'ready' : 'pending' } as const
  })
  const readyTracks = imported.filter(({ status }) => status === 'ready').length
  const details = {
    ...playlist,
    importedAt: Date.now(),
    status: readyTracks === tracks.length ? 'ready' : 'processing',
    totalTracks: tracks.length,
    readyTracks,
    unmatchedTracks: 0,
  } as const

  let playlistId = existing?._id
  if (playlistId) {
    await ctx.db.patch('playlists', playlistId, details)
  } else {
    playlistId = await ctx.db.insert('playlists', details)
  }
  for (const track of imported) {
    await ctx.db.insert('playlistTracks', { ...track, playlistId })
  }
  return playlistId
}
