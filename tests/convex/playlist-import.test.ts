import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, internal } from '../../convex/_generated/api'
import { createTestBackend } from './setup'

vi.mock('@convex-dev/action-cache', () => ({
  ActionCache: class {
    fetch = () => Promise.resolve('token')
  },
}))

const song = (name: string, artistName: string, isrc = 'OTHER') => ({
  id: `apple-${name}`,
  attributes: {
    name,
    artistName,
    albumName: 'Album',
    releaseDate: '1975-10-31',
    durationInMillis: 1000,
    isrc,
    artwork: { url: 'https://img.example.com/{w}x{h}.jpg' },
    previews: [{ url: `https://audio.example.com/${name}.m4a` }],
  },
})

const requests: Array<URL> = []

function respond(url: URL) {
  const isrc = url.searchParams.get('filter[isrc]')
  if (isrc === 'KNOWN') return { data: [song('By code', 'Queen', isrc)] }
  if (isrc === 'BROKEN') return undefined
  if (isrc) return { data: [] }
  const term = url.searchParams.get('term') ?? ''
  if (term.startsWith('Down')) return undefined
  if (term.startsWith('Nothing')) return { results: {} }
  return {
    results: {
      songs: {
        data: [
          song('Karaoke version', 'Cover band'),
          song('Killer Queen - Remastered 2011', 'Queen'),
        ],
      },
    },
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  requests.length = 0
  vi.stubGlobal('fetch', (input: string) => {
    const url = new URL(input)
    requests.push(url)
    const body = respond(url)
    return Promise.resolve(
      body ? Response.json(body) : new Response('down', { status: 500 }),
    )
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function importTracks(
  tracks: Array<{ title: string; artistNames: Array<string>; isrc?: string }>,
) {
  const t = createTestBackend()
  const playlistId = await t.mutation(
    internal.spotifyInternal.upsertPlaylistWithTracks,
    {
      ownerUserId: 'host',
      source: 'spotify',
      sourcePlaylistId: 'import',
      name: 'Import',
      tracks: tracks.map((track, position) => ({ ...track, position })),
    },
  )
  await t.mutation(async (ctx) => {
    await ctx.scheduler.runAfter(
      0,
      internal.playlistImport.processPlaylistBatch,
      { playlistId },
    )
  })
  await t.finishAllScheduledFunctions(() => {
    void vi.advanceTimersByTimeAsync(200)
  })
  const playlist = await t
    .withIdentity({ subject: 'host' })
    .query(api.playlists.get, { playlistId, includeAllTracks: true })
  if (!playlist) throw new Error('Missing playlist')
  return playlist
}

it('matches by recording code before it searches by text', async () => {
  const playlist = await importTracks([
    { title: 'Killer Queen', artistNames: ['Queen'], isrc: 'KNOWN' },
  ])
  expect(playlist).toMatchObject({ status: 'ready', readyTracks: 1 })
  expect(playlist.tracks[0]).toMatchObject({
    status: 'ready',
    title: 'By code',
    artistNames: ['Queen'],
    releaseYear: 1975,
    imageUrl: 'https://img.example.com/300x300.jpg',
    previewUrl: 'https://audio.example.com/By code.m4a',
  })
  expect(requests).toHaveLength(1)
})

it.each(['UNKNOWN', 'BROKEN'])(
  'falls back to the closest text result for code %s',
  async (isrc) => {
    const playlist = await importTracks([
      { title: 'Killer Queen', artistNames: ['Queen'], isrc },
    ])
    expect(playlist.tracks[0]).toMatchObject({
      status: 'ready',
      title: 'Killer Queen - Remastered 2011',
    })
    expect(requests.at(-1)?.searchParams.get('term')).toBe('Killer Queen Queen')
  },
)

it('takes the first result if no result is close', async () => {
  const playlist = await importTracks([
    { title: 'Bohemian Rhapsody', artistNames: ['Someone'] },
  ])
  expect(playlist.tracks[0].title).toBe('Karaoke version')
})

it('records why a track has no match', async () => {
  const playlist = await importTracks([
    { title: 'Nothing', artistNames: ['A'] },
    { title: 'Down', artistNames: ['B'] },
  ])
  expect(playlist).toMatchObject({ status: 'ready', unmatchedTracks: 2 })
  expect(playlist.tracks.map((track) => track.unmatchedReason)).toEqual([
    'No results found',
    'Search failed',
  ])
})

it('processes playlists that need more than one batch', async () => {
  const playlist = await importTracks(
    Array.from({ length: 12 }, () => ({
      title: 'Killer Queen',
      artistNames: ['Queen'],
    })),
  )
  expect(playlist).toMatchObject({ status: 'ready', readyTracks: 12 })
})
