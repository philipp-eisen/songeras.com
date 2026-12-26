import { ConvexError, v } from 'convex/values'
import {
  TRADE_COST,
  computeValidInsertionIndices,
  isValidSlotIndex,
} from '../shared/game-rules'
import { mutation } from './_generated/server'
import {
  listPlayers,
  requireGame,
  requireIdentity,
  verifyCanActForPlayer,
} from './lib/gameAccess'
import {
  addToTimeline,
  changeTokens,
  finishGame,
  getNextCard,
  getTimelineCards,
  startRound,
} from './lib/rounds'
import type { Doc, Id } from './_generated/dataModel'
import type { QueryCtx } from './_generated/server'

type Game = Doc<'games'>
type Round = NonNullable<Game['currentRound']>

const turnArgs = {
  gameId: v.id('games'),
  actingPlayerId: v.id('gamePlayers'),
}

// ===========================================
// Guards
// ===========================================

function requireRound(
  game: Game,
  action: string,
  phases: Array<Game['phase']>,
): Round {
  if (!phases.includes(game.phase)) {
    throw new ConvexError(`Cannot ${action} in current phase`)
  }
  if (!game.currentRound) throw new ConvexError('No active round')
  return game.currentRound
}

function requireTokensEnabled(game: Game) {
  if (!game.useTokens) {
    throw new ConvexError('Coins are not enabled for this game')
  }
}

async function requireActingPlayer(
  ctx: QueryCtx,
  game: Game,
  playerId: Id<'gamePlayers'>,
) {
  const player = await ctx.db.get('gamePlayers', playerId)
  if (!player) throw new ConvexError('Player not found')
  await verifyCanActForPlayer(ctx, game, player)
  return player
}

function requireActivePlayer(
  ctx: QueryCtx,
  game: Game,
  round: Round,
  playerId: Id<'gamePlayers'>,
) {
  if (playerId !== round.activePlayerId) throw new ConvexError('Not your turn')
  return requireActingPlayer(ctx, game, playerId)
}

/** The host can move any round forward, not only their own. */
async function requireHostOrActivePlayer(
  ctx: QueryCtx,
  game: Game,
  round: Round,
) {
  const identity = await requireIdentity(ctx)
  const activePlayer = await ctx.db.get('gamePlayers', round.activePlayerId)
  if (!activePlayer) throw new ConvexError('Active player not found')
  if (game.hostUserId !== identity.subject) {
    await verifyCanActForPlayer(ctx, game, activePlayer)
  }
  return activePlayer
}

// ===========================================
// Turn Mutations
// ===========================================

/** Discard the current card and draw a new one. Costs 1 token. */
export const skipRound = mutation({
  args: turnArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    requireTokensEnabled(game)
    const round = requireRound(game, 'skip', ['awaitingPlacement'])
    const player = await requireActivePlayer(
      ctx,
      game,
      round,
      args.actingPlayerId,
    )
    if (player.tokenBalance < 1)
      throw new ConvexError('Not enough coins to skip')

    await changeTokens(ctx, player, -1)
    await ctx.db.patch('gameCards', round.cardId, { state: 'discarded' })
    await startRound(ctx, game, player)
    return null
  },
})

/** Place the current card, or move it again before the reveal. */
export const placeCard = mutation({
  args: { ...turnArgs, insertIndex: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    const round = requireRound(game, 'place card', [
      'awaitingPlacement',
      'awaitingReveal',
    ])
    const player = await requireActivePlayer(
      ctx,
      game,
      round,
      args.actingPlayerId,
    )

    const timeline = await getTimelineCards(ctx, player._id)
    if (!isValidSlotIndex(args.insertIndex, timeline.length)) {
      throw new ConvexError('Invalid insertion index')
    }

    await ctx.db.patch('games', game._id, {
      phase: 'awaitingReveal',
      currentRound: { ...round, placementIndex: args.insertIndex },
    })
    return null
  },
})

/** Bet on the slot where the card belongs. Costs 1 token. */
export const placeBet = mutation({
  args: { ...turnArgs, slotIndex: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    requireTokensEnabled(game)
    const round = requireRound(game, 'bet', [
      'awaitingPlacement',
      'awaitingReveal',
    ])
    const bettor = await requireActingPlayer(ctx, game, args.actingPlayerId)

    if (bettor._id === round.activePlayerId) {
      throw new ConvexError('Cannot bet on your own turn')
    }
    if (bettor.tokenBalance < 1)
      throw new ConvexError('Not enough coins to bet')
    if (round.bets.some((bet) => bet.bettorPlayerId === bettor._id)) {
      throw new ConvexError('You already placed a bet this round')
    }

    const timeline = await getTimelineCards(ctx, round.activePlayerId)
    if (!isValidSlotIndex(args.slotIndex, timeline.length)) {
      throw new ConvexError('Invalid slot index')
    }
    if (round.bets.some((bet) => bet.slotIndex === args.slotIndex)) {
      throw new ConvexError('Another player already bet on this slot')
    }

    await changeTokens(ctx, bettor, -1)
    await ctx.db.patch('games', game._id, {
      currentRound: {
        ...round,
        bets: [
          ...round.bets,
          {
            bettorPlayerId: bettor._id,
            slotIndex: args.slotIndex,
            timestamp: Date.now(),
          },
        ],
      },
    })
    return null
  },
})

/** Show the title, artist and year to all players. */
export const revealCard = mutation({
  args: turnArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    const round = requireRound(game, 'reveal', ['awaitingReveal'])
    await requireHostOrActivePlayer(ctx, game, round)

    await ctx.db.patch('games', game._id, { phase: 'revealed' })
    return null
  },
})

/** Claim a token for a correct guess of the song, once per round. */
export const claimGuessToken = mutation({
  args: turnArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    requireTokensEnabled(game)
    const round = requireRound(game, 'claim a coin', ['revealed'])
    const player = await requireActingPlayer(ctx, game, args.actingPlayerId)

    if (round.tokenClaimers.includes(player._id)) {
      throw new ConvexError('You already claimed a coin this round')
    }
    if (player.tokenBalance >= game.maxTokens) {
      throw new ConvexError('You are at the maximum coin limit')
    }

    await changeTokens(ctx, player, 1)
    await ctx.db.patch('games', game._id, {
      currentRound: {
        ...round,
        tokenClaimers: [...round.tokenClaimers, player._id],
      },
    })
    return null
  },
})

/** Give the card to its winner, then end the game or start the next turn. */
export const resolveRound = mutation({
  args: turnArgs,
  returns: v.object({
    placementCorrect: v.boolean(),
    cardWentTo: v.union(
      v.literal('activePlayer'),
      v.literal('bettor'),
      v.literal('discard'),
    ),
    winningBettorId: v.optional(v.id('gamePlayers')),
    winnerId: v.optional(v.id('gamePlayers')),
  }),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    const round = requireRound(game, 'resolve', ['revealed'])
    const { placementIndex } = round
    if (placementIndex === undefined) throw new ConvexError('No placement')
    const activePlayer = await requireHostOrActivePlayer(ctx, game, round)

    const card = await ctx.db.get('gameCards', round.cardId)
    if (!card) throw new ConvexError('Card not found')

    const validIndices = computeValidInsertionIndices(
      await getTimelineCards(ctx, activePlayer._id),
      card.releaseYear,
    )
    const placementCorrect = validIndices.includes(placementIndex)

    // Bets are in the order they were placed, so the earliest correct bet wins.
    const winningBet = placementCorrect
      ? undefined
      : round.bets.find((bet) => validIndices.includes(bet.slotIndex))
    const bettor =
      winningBet && (await ctx.db.get('gamePlayers', winningBet.bettorPlayerId))

    const cardWinner = placementCorrect ? activePlayer : bettor
    let winnerId: Id<'gamePlayers'> | undefined
    if (cardWinner) {
      if (bettor) await changeTokens(ctx, bettor, 1)
      const { timelineLength } = await addToTimeline(
        ctx,
        cardWinner,
        card,
        placementCorrect ? placementIndex : undefined,
      )
      if (timelineLength >= game.winCondition) winnerId = cardWinner._id
    } else {
      await ctx.db.patch('gameCards', card._id, { state: 'discarded' })
    }

    if (winnerId) {
      await finishGame(ctx, game, winnerId)
    } else {
      const players = await listPlayers(ctx, game._id)
      const nextSeat = (game.currentTurnSeatIndex + 1) % players.length
      await startRound(ctx, game, players[nextSeat])
    }

    return {
      placementCorrect,
      cardWentTo: placementCorrect
        ? ('activePlayer' as const)
        : bettor
          ? ('bettor' as const)
          : ('discard' as const),
      winningBettorId: bettor?._id,
      winnerId,
    }
  },
})

/** Trade 3 tokens for the next deck card, which goes to its correct slot. */
export const tradeTokensForCard = mutation({
  args: turnArgs,
  returns: v.object({
    cardId: v.id('gameCards'),
    insertedAt: v.number(),
  }),
  handler: async (ctx, args) => {
    const game = await requireGame(ctx, args.gameId)
    requireTokensEnabled(game)
    // A new card moves the slots, so the placement and the bets must come later.
    const round = requireRound(game, 'buy a card', ['awaitingPlacement'])
    if (round.bets.length > 0) {
      throw new ConvexError('You cannot buy a card after a bet')
    }
    const player = await requireActivePlayer(
      ctx,
      game,
      round,
      args.actingPlayerId,
    )
    if (player.tokenBalance < TRADE_COST) {
      throw new ConvexError(`Need ${TRADE_COST} coins to buy a card`)
    }

    const card = await getNextCard(ctx, game._id)
    if (!card) throw new ConvexError('No cards remaining')

    await changeTokens(ctx, player, -TRADE_COST)
    const { insertIndex, timelineLength } = await addToTimeline(
      ctx,
      player,
      card,
    )
    if (timelineLength >= game.winCondition) {
      await finishGame(ctx, game, player._id)
    }

    return { cardId: card._id, insertedAt: insertIndex }
  },
})
