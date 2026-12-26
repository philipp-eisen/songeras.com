import { expect, it } from 'vitest'
import { api, internal } from '../../convex/_generated/api'
import { setupGame } from './setup'

it('moves the games and playlists of a guest to the new account', async () => {
  const { t, gameId, game } = await setupGame()
  const account = t.withIdentity({ subject: 'account' })
  expect(await account.query(api.games.get, { gameId })).toBeNull()

  await t.mutation(internal.guests.moveToAccount, {
    guestUserId: 'host',
    accountUserId: 'account',
  })

  expect(await account.query(api.games.get, { gameId })).toMatchObject({
    isCurrentUserHost: true,
    players: [{ isCurrentUser: true }, { isCurrentUser: false }],
  })
  expect(await account.query(api.playlists.listMine, {})).toHaveLength(1)
  await account.mutation(api.turns.placeCard, {
    gameId,
    actingPlayerId: game.players[0]._id,
    insertIndex: 0,
  })
})

it('keeps one seat for an account that is already in the game', async () => {
  const { t, host, gameId } = await setupGame()
  await t.mutation(internal.guests.moveToAccount, {
    guestUserId: 'guest',
    accountUserId: 'host',
  })
  const game = await host.query(api.games.get, { gameId })
  expect(game?.players.map(({ isCurrentUser }) => isCurrentUser)).toEqual([
    true,
    false,
  ])
})
