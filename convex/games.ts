import { ConvexError, v } from 'convex/values'
import { JOIN_CODE_LENGTH, MAX_NAME_LENGTH } from '../shared/game-rules'
import { mutation, query } from './_generated/server'
import {
  findUserSeat,
  listPlayers,
  requireGame,
  requireHostedLobby,
  requireIdentity,
  verifyCanActForPlayer,
} from './lib/gameAccess'
import { snapshotTrack } from './lib/gameCards'
import { buildGameResponse, gameResponseValidator } from './lib/gameResponse'
import { createRound } from './lib/rounds'
import { getStarterPlaylist } from './lib/starterPacks'
import { gameModeValidator, gamePhaseValidator } from './lib/validators'
import type { Doc, Id } from './_generated/dataModel'
import type { MutationCtx, QueryCtx } from './_generated/server'

// ===========================================
// Helper functions
// ===========================================

// Without the characters that are easy to confuse: 0, O, 1, I.
const JOIN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_JOIN_CODE_ATTEMPTS = 10
const MIN_DECK_SIZE = 10

function generateJoinCode(): string {
  return Array.from({ length: JOIN_CODE_LENGTH }, () =>
    JOIN_CODE_CHARS.charAt(Math.floor(Math.random() * JOIN_CODE_CHARS.length)),
  ).join('')
}

function findGameByJoinCode(ctx: QueryCtx, joinCode: string) {
  return ctx.db
    .query('games')
    .withIndex('by_joinCode', (q) => q.eq('joinCode', joinCode.toUpperCase()))
    .first()
}

async function createUniqueJoinCode(ctx: QueryCtx): Promise<string> {
  for (let attempt = 0; attempt < MAX_JOIN_CODE_ATTEMPTS; attempt++) {
    const joinCode = generateJoinCode()
    if (!(await findGameByJoinCode(ctx, joinCode))) return joinCode
  }
  throw new ConvexError('Could not generate unique join code')
}

/** Shuffle with the Fisher-Yates algorithm. */
function shuffle<T>(items: Array<T>): Array<T> {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

function cleanPlayerName(name: string): string {
  const cleaned = name.trim().slice(0, MAX_NAME_LENGTH)
  if (!cleaned) throw new ConvexError('Enter a name')
  return cleaned
}

async function requireOwnPlaylist(
  ctx: QueryCtx,
  playlistId: Id<'playlists'> | undefined,
  userId: string,
) {
  const playlist = playlistId && (await ctx.db.get('playlists', playlistId))
  if (!playlist || playlist.ownerUserId !== userId) {
    throw new ConvexError('Playlist not found or not owned by you')
  }
  return playlist._id
}

/** Remove a player and close the gap in the turn order. */
async function removePlayer(ctx: MutationCtx, player: Doc<'gamePlayers'>) {
  await ctx.db.delete('gamePlayers', player._id)
  const players = await listPlayers(ctx, player.gameId)
  for (const [seatIndex, { _id, seatIndex: oldIndex }] of players.entries()) {
    if (oldIndex !== seatIndex) {
      await ctx.db.patch('gamePlayers', _id, { seatIndex })
    }
  }
}

// ===========================================
// Game Creation
// ===========================================

/**
 * Create a new game
 *
 * For hostOnly mode: pass player names to create local seats
 * For sidecars mode: host creates the game and shares the join code
 */
export const create = mutation({
  args: {
    // Give one of these: your own playlist, or a ready-made pack
    playlistId: v.optional(v.id('playlists')),
    starterPackId: v.optional(v.string()),
    mode: gameModeValidator,
    // The host is first. Only a hostOnly game uses the other names.
    playerNames: v.optional(v.array(v.string())),
    // Game options
    useTokens: v.optional(v.boolean()),
    startingTokens: v.optional(v.number()),
    maxTokens: v.optional(v.number()),
    winCondition: v.optional(v.number()),
  },
  returns: v.object({
    gameId: v.id('games'),
    joinCode: v.string(),
  }),
  handler: async (ctx, args) => {
    const { subject: userId, name = 'Host' } = await requireIdentity(ctx)

    const playlistId = args.starterPackId
      ? await getStarterPlaylist(ctx, args.starterPackId)
      : await requireOwnPlaylist(ctx, args.playlistId, userId)

    const joinCode = await createUniqueJoinCode(ctx)
    const startingTokens = args.startingTokens ?? 2
    const gameId = await ctx.db.insert('games', {
      hostUserId: userId,
      joinCode,
      mode: args.mode,
      playlistId,
      useTokens: args.useTokens ?? true,
      startingTokens,
      maxTokens: args.maxTokens ?? 5,
      winCondition: args.winCondition ?? 10,
      phase: 'lobby',
      currentTurnSeatIndex: 0,
      createdAt: Date.now(),
    })

    const isLocal = args.mode === 'hostOnly'
    const names = args.playerNames?.length ? args.playerNames : [name]
    const seatNames = isLocal ? names : names.slice(0, 1)
    for (const [seatIndex, seatName] of seatNames.entries()) {
      await ctx.db.insert('gamePlayers', {
        gameId,
        seatIndex,
        displayName: cleanPlayerName(seatName),
        ...(isLocal ? { kind: 'local' } : { kind: 'user', userId }),
        tokenBalance: startingTokens,
        isHostSeat: seatIndex === 0,
      })
    }

    return { gameId, joinCode }
  },
})

/**
 * Add a local player seat to a host-only game (in lobby phase)
 */
export const addLocalPlayer = mutation({
  args: {
    gameId: v.id('games'),
    displayName: v.string(),
  },
  returns: v.id('gamePlayers'),
  handler: async (ctx, args) => {
    const game = await requireHostedLobby(ctx, args.gameId, 'add local players')
    if (game.mode !== 'hostOnly') {
      throw new ConvexError('Cannot add local players in sidecars mode')
    }

    const players = await listPlayers(ctx, game._id)
    return ctx.db.insert('gamePlayers', {
      gameId: game._id,
      seatIndex: players.length,
      displayName: cleanPlayerName(args.displayName),
      kind: 'local',
      tokenBalance: game.startingTokens,
      isHostSeat: false,
    })
  },
})

/**
 * Remove a local player seat from a host-only game (in lobby phase)
 */
export const removeLocalPlayer = mutation({
  args: {
    playerId: v.id('gamePlayers'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const player = await ctx.db.get('gamePlayers', args.playerId)
    if (!player) throw new ConvexError('Player not found')

    const game = await requireHostedLobby(ctx, player.gameId, 'remove players')
    if (game.mode !== 'hostOnly') {
      throw new ConvexError('Cannot remove local players in sidecars mode')
    }
    if (player.isHostSeat) throw new ConvexError('Cannot remove the host seat')

    await removePlayer(ctx, player)
    return null
  },
})

/** Rename your own seat, or a local seat of your game, in the lobby. */
export const renamePlayer = mutation({
  args: {
    playerId: v.id('gamePlayers'),
    displayName: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const player = await ctx.db.get('gamePlayers', args.playerId)
    if (!player) throw new ConvexError('Player not found')
    const game = await requireGame(ctx, player.gameId)
    await verifyCanActForPlayer(ctx, game, player)
    if (game.phase !== 'lobby')
      throw new ConvexError('Game has already started')

    await ctx.db.patch('gamePlayers', player._id, {
      displayName: cleanPlayerName(args.displayName),
    })
    return null
  },
})

/**
 * Join a game by code (sidecars mode only)
 */
export const joinByCode = mutation({
  args: {
    joinCode: v.string(),
    displayName: v.optional(v.string()),
  },
  returns: v.object({
    gameId: v.id('games'),
    playerId: v.id('gamePlayers'),
  }),
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx)
    const userId = identity.subject

    const game = await findGameByJoinCode(ctx, args.joinCode)
    if (!game) throw new ConvexError('Game not found. Check the join code.')
    if (game.mode !== 'sidecars') {
      throw new ConvexError('This game does not accept remote players')
    }
    if (game.phase !== 'lobby')
      throw new ConvexError('Game has already started')

    const existingSeat = await findUserSeat(ctx, game._id, userId)
    if (existingSeat) return { gameId: game._id, playerId: existingSeat._id }

    const players = await listPlayers(ctx, game._id)
    const playerId = await ctx.db.insert('gamePlayers', {
      gameId: game._id,
      seatIndex: players.length,
      displayName: cleanPlayerName(
        args.displayName ?? identity.name ?? 'Player',
      ),
      kind: 'user',
      userId,
      tokenBalance: game.startingTokens,
      isHostSeat: false,
    })
    return { gameId: game._id, playerId }
  },
})

/**
 * Leave a game (sidecars mode only, in lobby phase)
 */
export const leave = mutation({
  args: {
    gameId: v.id('games'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx)
    const game = await requireGame(ctx, args.gameId)
    if (game.phase !== 'lobby') {
      throw new ConvexError('Cannot leave after game has started')
    }

    const player = await findUserSeat(ctx, game._id, identity.subject)
    if (!player) throw new ConvexError('You are not in this game')
    if (player.isHostSeat) {
      throw new ConvexError('Host cannot leave. Delete the game instead.')
    }

    await removePlayer(ctx, player)
    return null
  },
})

/**
 * Delete a game (host only, in lobby phase)
 */
export const deleteGame = mutation({
  args: {
    gameId: v.id('games'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireHostedLobby(ctx, args.gameId, 'delete the game')
    for (const player of await listPlayers(ctx, game._id)) {
      await ctx.db.delete('gamePlayers', player._id)
    }
    await ctx.db.delete('games', game._id)
    return null
  },
})

// ===========================================
// Game Start
// ===========================================

/**
 * Start the game (host only)
 * - Materializes gameCards from playlist (ready tracks only)
 * - Shuffles the deck
 * - Deals 1 starting card to each player's timeline
 */
export const start = mutation({
  args: {
    gameId: v.id('games'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireHostedLobby(ctx, args.gameId, 'start the game')

    const playlist = await ctx.db.get('playlists', game.playlistId)
    if (!playlist) throw new ConvexError('Playlist not found')
    if (playlist.status !== 'ready') {
      throw new ConvexError(
        'Playlist is still processing. Please wait until all tracks are matched.',
      )
    }

    const players = await listPlayers(ctx, game._id)
    if (players.length === 0) {
      throw new ConvexError('Need at least 1 player to start')
    }

    const readyTracks = await ctx.db
      .query('playlistTracks')
      .withIndex('by_playlistId_and_status', (q) =>
        q.eq('playlistId', game.playlistId).eq('status', 'ready'),
      )
      .collect()
    const cards = readyTracks.flatMap((track) =>
      track.releaseYear === undefined || !track.previewUrl
        ? []
        : [
            {
              gameId: game._id,
              trackId: track._id,
              trackSnapshot: snapshotTrack(track),
              releaseYear: track.releaseYear,
            },
          ],
    )
    const minCards = players.length + MIN_DECK_SIZE
    if (cards.length < minCards) {
      throw new ConvexError(
        `This playlist needs at least ${minCards} playable songs. It has ${cards.length}.`,
      )
    }

    const shuffled = shuffle(cards)
    const startingCards = shuffled.slice(0, players.length)
    const [firstCard, ...deck] = shuffled.slice(players.length)

    for (const [i, card] of startingCards.entries()) {
      const playerId = players[i]._id
      const cardId = await ctx.db.insert('gameCards', {
        ...card,
        state: 'timeline',
        ownerPlayerId: playerId,
      })
      await ctx.db.insert('timelineEntries', {
        gameId: game._id,
        playerId,
        cardId,
        position: 0,
      })
    }
    const firstCardId = await ctx.db.insert('gameCards', {
      ...firstCard,
      state: 'inRound',
    })
    for (const [deckOrder, card] of deck.entries()) {
      await ctx.db.insert('gameCards', { ...card, state: 'deck', deckOrder })
    }

    await ctx.db.patch('games', game._id, {
      phase: 'awaitingPlacement',
      currentTurnSeatIndex: 0,
      startedAt: Date.now(),
      currentRound: createRound(firstCardId, players[0]._id),
    })
    return null
  },
})

// ===========================================
// Game Queries
// ===========================================

/**
 * Get game by join code (for players in the game)
 */
export const getByJoinCode = query({
  args: { joinCode: v.string() },
  returns: v.union(gameResponseValidator, v.null()),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return null
    const game = await findGameByJoinCode(ctx, args.joinCode)
    return game && buildGameResponse(ctx, game, identity.subject)
  },
})

/**
 * Get game by ID (for players in the game)
 */
export const get = query({
  args: { gameId: v.id('games') },
  returns: v.union(gameResponseValidator, v.null()),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return null
    const game = await ctx.db.get('games', args.gameId)
    return game && buildGameResponse(ctx, game, identity.subject)
  },
})

/**
 * List games the current user is host of or participating in
 */
export const listMine = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id('games'),
      joinCode: v.string(),
      mode: gameModeValidator,
      phase: gamePhaseValidator,
      playlistName: v.optional(v.string()),
      playerCount: v.number(),
      createdAt: v.number(),
      isHost: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity()
    if (!identity) return []
    const userId = identity.subject

    const hostedGames = await ctx.db
      .query('games')
      .withIndex('by_hostUserId', (q) => q.eq('hostUserId', userId))
      .collect()
    const seats = await ctx.db
      .query('gamePlayers')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .collect()
    const seatGames = await Promise.all(
      seats.map((seat) => ctx.db.get('games', seat.gameId)),
    )
    const joinedGames = seatGames
      .filter((game) => game !== null)
      .filter((game) => game.hostUserId !== userId)

    const games = await Promise.all(
      [...hostedGames, ...joinedGames].map(async (game) => {
        const playlist = await ctx.db.get('playlists', game.playlistId)
        const players = await listPlayers(ctx, game._id)
        return {
          _id: game._id,
          joinCode: game.joinCode,
          mode: game.mode,
          phase: game.phase,
          playlistName: playlist?.name,
          playerCount: players.length,
          createdAt: game.createdAt,
          isHost: game.hostUserId === userId,
        }
      }),
    )
    return games.sort((a, b) => b.createdAt - a.createdAt)
  },
})
