import { expect, it } from 'vitest'
import { api } from '../../convex/_generated/api'
import { createTestBackend } from './setup'

it('hides the Apple Music link until the reveal', async () => {
  const host = createTestBackend().withIdentity({ subject: 'host' })
  const { gameId } = await host.mutation(api.games.create, {
    starterPackId: 'party',
    mode: 'hostOnly',
  })
  await host.mutation(api.games.start, { gameId })
  const getLink = async () =>
    (await host.query(api.timelines.getCurrentRoundSongPreview, { gameId }))
      ?.appleMusicId
  expect(await getLink()).toBeUndefined()

  const game = await host.query(api.games.get, { gameId })
  if (!game) throw new Error('Missing game')
  const args = { gameId, actingPlayerId: game.players[0]._id }
  await host.mutation(api.turns.placeCard, { ...args, insertIndex: 0 })
  expect(await getLink()).toBeUndefined()
  await host.mutation(api.turns.revealCard, args)
  expect(await getLink()).toMatch(/^\d+$/)
})
