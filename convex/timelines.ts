import { v } from 'convex/values'
import { query } from './_generated/server'
import { getAccessibleGame, isSeatOf, listPlayers } from './lib/gameAccess'
import { getCardTrack } from './lib/gameCards'
import { getTimelineCards } from './lib/rounds'
import type { Doc, Id } from './_generated/dataModel'
import type { QueryCtx } from './_generated/server'

async function describeTimeline(ctx: QueryCtx, playerId: Id<'gamePlayers'>) {
  const cards = await getTimelineCards(ctx, playerId)
  const described = await Promise.all(
    cards.map(async (card, position) => {
      const track = await getCardTrack(ctx, card)
      return (
        track && {
          _id: card._id,
          position,
          title: track.title,
          artistNames: track.artistNames,
          releaseYear: card.releaseYear,
          imageUrl: track.imageUrl,
        }
      )
    }),
  )
  return described.filter((card) => card !== null)
}

/** Get the round card of a game, if the caller can see the game in this phase. */
async function getRoundCard(
  ctx: QueryCtx,
  gameId: Id<'games'>,
  phases: Array<Doc<'games'>['phase']>,
) {
  const game = (await getAccessibleGame(ctx, gameId))?.game
  if (!game?.currentRound || !phases.includes(game.phase)) return null

  const card = await ctx.db.get('gameCards', game.currentRound.cardId)
  const track = card && (await getCardTrack(ctx, card))
  return track && { card, track, isRevealed: game.phase === 'revealed' }
}

/** Get the timelines of all players of a game, in turn order. */
export const getAllTimelines = query({
  args: { gameId: v.id('games') },
  returns: v.union(
    v.array(
      v.object({
        playerId: v.id('gamePlayers'),
        displayName: v.string(),
        seatIndex: v.number(),
        tokenBalance: v.number(),
        isCurrentUser: v.boolean(),
        cards: v.array(
          v.object({
            _id: v.id('gameCards'),
            position: v.number(),
            title: v.string(),
            artistNames: v.array(v.string()),
            releaseYear: v.number(),
            imageUrl: v.optional(v.string()),
          }),
        ),
      }),
    ),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const access = await getAccessibleGame(ctx, args.gameId)
    if (!access) return null

    const players = await listPlayers(ctx, args.gameId)
    return Promise.all(
      players.map(async (player) => ({
        playerId: player._id,
        displayName: player.displayName,
        seatIndex: player.seatIndex,
        tokenBalance: player.tokenBalance,
        isCurrentUser: isSeatOf(player, access.identity.subject),
        cards: await describeTimeline(ctx, player._id),
      })),
    )
  },
})

/** Get the audio of the round song. The Apple Music link shows the title, so it stays hidden until the reveal. */
export const getCurrentRoundSongPreview = query({
  args: { gameId: v.id('games') },
  returns: v.union(
    v.object({
      previewUrl: v.optional(v.string()),
      appleMusicId: v.optional(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const round = await getRoundCard(ctx, args.gameId, [
      'awaitingPlacement',
      'awaitingReveal',
      'revealed',
    ])
    return (
      round && {
        previewUrl: round.track.previewUrl,
        appleMusicId: round.isRevealed ? round.track.appleMusicId : undefined,
      }
    )
  },
})

/** Get the round card after the reveal. */
export const getCurrentRoundCard = query({
  args: { gameId: v.id('games') },
  returns: v.union(
    v.object({
      _id: v.id('gameCards'),
      title: v.string(),
      artistNames: v.array(v.string()),
      releaseYear: v.number(),
      imageUrl: v.optional(v.string()),
      previewUrl: v.optional(v.string()),
      spotifyTrackId: v.optional(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const round = await getRoundCard(ctx, args.gameId, ['revealed'])
    return (
      round && {
        _id: round.card._id,
        title: round.track.title,
        artistNames: round.track.artistNames,
        releaseYear: round.card.releaseYear,
        imageUrl: round.track.imageUrl,
        previewUrl: round.track.previewUrl,
        spotifyTrackId: round.track.spotifyTrackId,
      }
    )
  },
})
