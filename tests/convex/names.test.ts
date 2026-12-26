import { expect, it } from 'vitest'
import { api } from '../../convex/_generated/api'
import { createTestBackend, setupGame } from './setup'

async function setupLobby() {
  const t = createTestBackend()
  const host = t.withIdentity({ subject: 'host', name: 'Anonymous' })
  const guest = t.withIdentity({ subject: 'guest', name: 'Anonymous' })
  const { gameId, joinCode } = await host.mutation(api.games.create, {
    starterPackId: 'party',
    mode: 'sidecars',
    playerNames: ['Ada', 'Ignored'],
  })
  const { playerId } = await guest.mutation(api.games.joinByCode, {
    joinCode,
    displayName: '  Bo  ',
  })
  const getNames = async () =>
    (await host.query(api.games.get, { gameId }))?.players.map(
      ({ displayName }) => displayName,
    )
  return { host, guest, playerId, getNames }
}

it('uses the names that the players choose', async () => {
  const { guest, playerId, getNames } = await setupLobby()
  expect(await getNames()).toEqual(['Ada', 'Bo'])
  await guest.mutation(api.games.renamePlayer, {
    playerId,
    displayName: 'A very long name that does not fit',
  })
  expect(await getNames()).toEqual(['Ada', 'A very long name tha'])
})

it('protects names from other users and empty input', async () => {
  const { host, guest, playerId } = await setupLobby()
  await expect(
    host.mutation(api.games.renamePlayer, { playerId, displayName: 'X' }),
  ).rejects.toThrow('You cannot act for this player')
  await expect(
    guest.mutation(api.games.renamePlayer, { playerId, displayName: ' ' }),
  ).rejects.toThrow('Enter a name')
})

it('locks names after the game starts', async () => {
  const { host, game } = await setupGame('hostOnly')
  await expect(
    host.mutation(api.games.renamePlayer, {
      playerId: game.players[1]._id,
      displayName: 'Late',
    }),
  ).rejects.toThrow('Game has already started')
})
