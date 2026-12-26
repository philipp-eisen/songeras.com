import { ConvexError } from 'convex/values'
import { STARTER_PACKS } from '../../shared/starter-packs'
import { findImportedPlaylist, savePlaylist } from './playlistTracks'
import songs from './starterSongs.json'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'

/** Change this with the songs. New games then use a new playlist. */
const SONGS_VERSION = '2026-12-26'
const OWNER = 'songeras'

/** All games share one playlist for each pack. The first game creates it. */
export async function getStarterPlaylist(
  ctx: MutationCtx,
  packId: string,
): Promise<Id<'playlists'>> {
  const pack = STARTER_PACKS.find(({ id }) => id === packId)
  if (!pack) throw new ConvexError('This music pack does not exist')

  const key = {
    ownerUserId: OWNER,
    source: 'starter',
    sourcePlaylistId: `${pack.id}@${SONGS_VERSION}`,
  } as const
  const existing = await findImportedPlaylist(ctx, key)
  if (existing) return existing._id

  return savePlaylist(ctx, {
    ...key,
    name: pack.name,
    description: pack.description,
    tracks: songs
      .filter(({ year }) => year >= pack.from && year <= pack.to)
      .map(({ title, artist, year, ...media }, position) => ({
        ...media,
        position,
        title,
        artistNames: [artist],
        releaseYear: year,
      })),
  })
}
