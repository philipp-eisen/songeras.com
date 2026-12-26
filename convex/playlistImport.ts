import { v } from 'convex/values'
import { internal } from './_generated/api'
import { internalAction } from './_generated/server'
import { findSongByIsrc, searchSongs } from './lib/appleMusic'
import type { ActionCtx } from './_generated/server'
import type { CatalogSong } from './lib/appleMusic'

const BATCH_SIZE = 10
const RATE_LIMIT_DELAY_MS = 100
const MIN_WORD_OVERLAP = 0.8

type Match = { song: CatalogSong } | { reason: string }

/** Find a track by its recording code first, because text search can be wrong. */
async function matchTrack(
  ctx: ActionCtx,
  track: { title: string; artistNames: Array<string>; isrc?: string },
): Promise<Match> {
  if (track.isrc) {
    try {
      const song = await findSongByIsrc(ctx, track.isrc)
      if (song) return { song }
    } catch (error) {
      console.warn('[Import] ISRC lookup failed, trying text search:', error)
    }
  }

  const artist = track.artistNames[0] ?? 'Unknown Artist'
  try {
    const songs = await searchSongs(ctx, `${track.title} ${artist}`)
    if (songs.length === 0) return { reason: 'No results found' }

    const closeMatch = songs.find(
      (song) =>
        isSimilar(track.title, song.title) &&
        isSimilar(artist, song.artistName),
    )
    return { song: closeMatch ?? songs[0] }
  } catch (error) {
    console.error('[Import] Text search failed:', error)
    return { reason: 'Search failed' }
  }
}

/** Match a batch of pending tracks, then schedule the next batch if needed. */
export const processPlaylistBatch = internalAction({
  args: { playlistId: v.id('playlists') },
  returns: v.null(),
  handler: async (ctx, { playlistId }) => {
    const tracks = await ctx.runQuery(
      internal.playlistImportInternal.getPendingTracks,
      { playlistId, limit: BATCH_SIZE },
    )

    for (const track of tracks) {
      const match = await matchTrack(ctx, track)
      if ('song' in match) {
        const { artistName, artworkUrl, ...song } = match.song
        await ctx.runMutation(internal.playlistImportInternal.markTrackReady, {
          ...song,
          trackId: track._id,
          artistNames: [artistName],
          imageUrl: artworkUrl,
        })
      } else {
        await ctx.runMutation(
          internal.playlistImportInternal.markTrackUnmatched,
          { trackId: track._id, reason: match.reason },
        )
      }
      await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_DELAY_MS))
    }

    const { pendingCount } = await ctx.runMutation(
      internal.playlistImportInternal.updatePlaylistCounts,
      { playlistId },
    )
    if (pendingCount > 0) {
      await ctx.scheduler.runAfter(
        0,
        internal.playlistImport.processPlaylistBatch,
        { playlistId },
      )
    }
    return null
  },
})

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Compare names, but accept additions such as "Remastered 2011". */
function isSimilar(first: string, second: string): boolean {
  const a = normalize(first)
  const b = normalize(second)
  if (a.includes(b) || b.includes(a)) return true

  const wordsA = new Set(a.split(' '))
  const wordsB = new Set(b.split(' '))
  const overlap = [...wordsA].filter((word) => wordsB.has(word)).length
  return overlap / Math.max(wordsA.size, wordsB.size) >= MIN_WORD_OVERLAP
}
