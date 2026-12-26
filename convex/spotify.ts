'use node'

import { SpotifyApi } from '@spotify/web-api-ts-sdk'
import { ConvexError, v } from 'convex/values'
import { action, env } from './_generated/server'
import { internal } from './_generated/api'
import { requireIdentity } from './lib/gameAccess'
import { parseReleaseYear } from './lib/releaseYear'
import type { Page, PlaylistedTrack, Track } from '@spotify/web-api-ts-sdk'
import type { Id } from './_generated/dataModel'

const PAGE_SIZE = 50

/**
 * Parse a Spotify playlist URL/ID to extract just the playlist ID
 * Handles:
 * - "spotify:playlist:xxxxx"
 * - "https://open.spotify.com/playlist/xxxxx"
 * - "https://open.spotify.com/playlist/xxxxx?si=yyyyy"
 * - "xxxxx" (raw ID)
 */
function parseSpotifyPlaylistId(input: string): string {
  // URI format
  if (input.startsWith('spotify:playlist:')) {
    return input.replace('spotify:playlist:', '')
  }

  // URL format
  const urlMatch = input.match(/playlist\/([a-zA-Z0-9]+)/)
  if (urlMatch) {
    return urlMatch[1]
  }

  // Assume it's already just the ID
  return input
}

/**
 * Get an access token using Spotify's Client Credentials flow.
 * This allows accessing public resources (like public playlists) without user authorization.
 * @see https://developer.spotify.com/documentation/web-api/tutorials/client-credentials-flow
 */
async function getClientCredentialsToken(): Promise<string> {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(
      `Failed to get Spotify client credentials token: ${response.status} ${errorText}`,
    )
  }

  const data = await response.json()
  return data.access_token
}

/** Fetch all pages of a playlist, without local files and podcast episodes. */
async function fetchPlaylistTracks(
  sdk: SpotifyApi,
  playlistId: string,
): Promise<Array<Track>> {
  const items: Array<PlaylistedTrack> = []
  let page: Page<PlaylistedTrack>
  do {
    page = await sdk.playlists.getPlaylistItems(
      playlistId,
      undefined,
      'items(track(id,name,artists(name),album(name,release_date,images),preview_url,uri,external_ids)),next,total',
      PAGE_SIZE,
      items.length,
    )
    items.push(...page.items)
  } while (page.next)

  return items
    .map((item) => item.track)
    .filter((track): track is Track => 'album' in track && Boolean(track.id))
}

/** Import a public playlist. Apple Music matching continues in the background. */
export const importSpotifyPlaylist = action({
  args: { playlistUrlOrId: v.string() },
  returns: v.object({
    playlistId: v.id('playlists'),
    trackCount: v.number(),
  }),
  handler: async (
    ctx,
    args,
  ): Promise<{ playlistId: Id<'playlists'>; trackCount: number }> => {
    const identity = await requireIdentity(ctx)

    const sdk = SpotifyApi.withAccessToken(env.SPOTIFY_CLIENT_ID, {
      access_token: await getClientCredentialsToken(),
      token_type: 'Bearer',
      expires_in: 3600,
      refresh_token: '',
    })
    const spotifyPlaylistId = parseSpotifyPlaylistId(args.playlistUrlOrId)
    const [playlist, tracks] = await Promise.all([
      sdk.playlists.getPlaylist(
        spotifyPlaylistId,
        undefined,
        'id,name,description,images,tracks(total),snapshot_id',
      ),
      fetchPlaylistTracks(sdk, spotifyPlaylistId),
    ]).catch((error: unknown) => {
      console.error('[Spotify] Playlist request failed:', error)
      throw new ConvexError(
        'We cannot open this playlist. Check the link, and make sure that the playlist is public.',
      )
    })

    const playlistId = await ctx.runMutation(
      internal.spotifyInternal.upsertPlaylistWithTracks,
      {
        ownerUserId: identity.subject,
        source: 'spotify',
        sourcePlaylistId: playlist.id,
        name: playlist.name,
        description: playlist.description || undefined,
        imageUrl: playlist.images[0]?.url,
        tracks: tracks.map((track, position) => ({
          position,
          title: track.name,
          artistNames: track.artists.map((artist) => artist.name),
          releaseYear: parseReleaseYear(track.album.release_date),
          imageUrl: track.album.images[0]?.url,
          spotifyTrackId: track.id,
          // Spotify marks this field as deprecated, so it can be missing.
          isrc: (track.external_ids as Track['external_ids'] | undefined)?.isrc,
        })),
      },
    )
    await ctx.scheduler.runAfter(
      0,
      internal.playlistImport.processPlaylistBatch,
      { playlistId },
    )

    return { playlistId, trackCount: tracks.length }
  },
})
