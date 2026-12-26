import { expect, it } from 'vitest'
import { api } from '../../convex/_generated/api'
import { STARTER_PACKS } from '../../shared/starter-packs'
import { createTestBackend } from './setup'

it.each(STARTER_PACKS)(
  'starts a game with the $name pack and no playlist',
  async ({ id, name, from, to }) => {
    const host = createTestBackend().withIdentity({ subject: 'host' })
    const { gameId } = await host.mutation(api.games.create, {
      starterPackId: id,
      mode: 'hostOnly',
      playerNames: ['Ada', 'Bo'],
    })
    await host.mutation(api.games.start, { gameId })

    const game = await host.query(api.games.get, { gameId })
    expect(game?.playlistName).toBe(name)
    expect(game?.phase).toBe('awaitingPlacement')
    expect(game?.deckRemaining).toBeGreaterThan(30)

    const timelines = await host.query(api.timelines.getAllTimelines, {
      gameId,
    })
    const years = timelines?.flatMap(({ cards }) =>
      cards.map(({ releaseYear }) => releaseYear),
    )
    expect(years).toHaveLength(2)
    expect(years?.every((year) => year >= from && year <= to)).toBe(true)

    const preview = await host.query(api.timelines.getCurrentRoundSongPreview, {
      gameId,
    })
    expect(preview?.previewUrl).toMatch(/^https:\/\/audio-ssl\.itunes\.apple/)
  },
)

it('shares one playlist between all games with the same pack', async () => {
  const t = createTestBackend()
  for (const subject of ['host', 'other host']) {
    await t.withIdentity({ subject }).mutation(api.games.create, {
      starterPackId: 'party',
      mode: 'sidecars',
    })
  }
  const playlists = await t.run((ctx) => ctx.db.query('playlists').collect())
  expect(playlists).toHaveLength(1)
  expect(
    await t.withIdentity({ subject: 'host' }).query(api.playlists.listMine),
  ).toEqual([])
})

it('rejects an unknown pack and a game without music', async () => {
  const host = createTestBackend().withIdentity({ subject: 'host' })
  await expect(
    host.mutation(api.games.create, { starterPackId: 'x', mode: 'hostOnly' }),
  ).rejects.toThrow('This music pack does not exist')
  await expect(
    host.mutation(api.games.create, { mode: 'hostOnly' }),
  ).rejects.toThrow('Playlist not found')
})
