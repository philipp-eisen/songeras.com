import { describe, expect, it } from 'vitest'
import { getGuide, getRoundResult, getTurn } from '../src/lib/turn'
import type {
  CardData,
  GameData,
  PlayerData,
  TimelineData,
} from '../src/components/play/types'
import type { Id } from '../convex/_generated/dataModel'

const ANA = 'ana' as Id<'gamePlayers'>
const BEN = 'ben' as Id<'gamePlayers'>

const createPlayer = (
  _id: Id<'gamePlayers'>,
  seatIndex: number,
  player: Partial<PlayerData>,
): PlayerData => ({
  _id,
  seatIndex,
  displayName: _id,
  kind: 'user',
  userId: _id,
  tokenBalance: 2,
  isHostSeat: seatIndex === 0,
  isCurrentUser: false,
  ...player,
})

type RoundData = NonNullable<GameData['currentRound']>

interface Setup {
  /** The player who looks at the screen. Nobody has an own seat on one screen */
  viewer?: Id<'gamePlayers'>
  phase?: GameData['phase']
  round?: Partial<RoundData>
  coins?: number
}

/** Ana is the host, and it is her turn. */
function setup({ viewer, phase, round, coins = 2 }: Setup) {
  const player: Partial<PlayerData> = {
    kind: viewer ? 'user' : 'local',
    tokenBalance: coins,
  }
  const game: GameData = {
    _id: 'game' as Id<'games'>,
    hostUserId: ANA,
    isCurrentUserHost: viewer !== BEN,
    joinCode: 'ABC234',
    mode: viewer ? 'sidecars' : 'hostOnly',
    playlistId: 'playlist' as Id<'playlists'>,
    playlistName: 'Songs',
    useTokens: true,
    startingTokens: 2,
    maxTokens: 5,
    winCondition: 10,
    phase: phase ?? 'awaitingPlacement',
    currentTurnSeatIndex: 0,
    createdAt: 1,
    startedAt: 1,
    winnerId: undefined,
    finishedAt: undefined,
    deckRemaining: 10,
    players: [
      createPlayer(ANA, 0, { ...player, isCurrentUser: viewer === ANA }),
      createPlayer(BEN, 1, { ...player, isCurrentUser: viewer === BEN }),
    ],
    currentRound: {
      cardId: 'card' as Id<'gameCards'>,
      activePlayerId: ANA,
      bets: [],
      tokenClaimers: [],
      ...round,
    },
  }
  const timeline: TimelineData = {
    playerId: ANA,
    displayName: 'ana',
    seatIndex: 0,
    tokenBalance: coins,
    isCurrentUser: viewer === ANA,
    cards: [1980, 2000].map((releaseYear, position) => ({
      _id: `${releaseYear}` as Id<'gameCards'>,
      position,
      title: 'Song',
      artistNames: ['Artist'],
      releaseYear,
      imageUrl: undefined,
    })),
  }
  const turn = getTurn(game, [timeline])
  if (!turn) throw new Error('Missing turn')
  return { game, timeline, turn }
}

const bet = (bettorPlayerId: Id<'gamePlayers'>, slotIndex: number) => ({
  bettorPlayerId,
  slotIndex,
  timestamp: 1,
})

describe('getTurn', () => {
  it('lets the active player place and spend, but not bet', () => {
    expect(setup({ viewer: ANA, coins: 3 }).turn).toMatchObject({
      isMyTurn: true,
      canPlace: true,
      canSkip: true,
      canBuyCard: true,
      bettor: undefined,
    })
  })

  it('lets another player only bet, once and with a coin', () => {
    const { turn } = setup({ viewer: BEN })
    expect(turn).toMatchObject({
      isMyTurn: false,
      canPlace: false,
      canAdvance: false,
      canSkip: false,
    })
    expect(turn.bettor?._id).toBe(BEN)
    expect(setup({ viewer: BEN, coins: 0 }).turn.bettor).toBeUndefined()
    expect(
      setup({ viewer: BEN, round: { bets: [bet(BEN, 0)] } }).turn.bettor,
    ).toBeUndefined()
  })

  it('lets the host play for everyone on one screen', () => {
    expect(setup({}).turn).toMatchObject({
      isMyTurn: true,
      canPlace: true,
      bettor: undefined,
    })
  })

  it('stops spending after the placement, and buying after a bet', () => {
    expect(
      setup({ viewer: ANA, coins: 3, phase: 'awaitingReveal' }).turn,
    ).toMatchObject({ canPlace: true, canSkip: false, canBuyCard: false })
    expect(
      setup({ viewer: ANA, coins: 3, round: { bets: [bet(BEN, 0)] } }).turn,
    ).toMatchObject({ canSkip: true, canBuyCard: false })
  })

  it('offers the bonus coin after the reveal, once and below the maximum', () => {
    const phase = 'revealed'
    expect(setup({ viewer: BEN, phase }).turn.claimant?._id).toBe(BEN)
    expect(setup({ phase }).turn.claimant?._id).toBe(ANA)
    expect(
      setup({ viewer: BEN, phase, coins: 5 }).turn.claimant,
    ).toBeUndefined()
    expect(
      setup({ viewer: BEN, phase, round: { tokenClaimers: [BEN] } }).turn
        .claimant,
    ).toBeUndefined()
  })
})

describe('getRoundResult', () => {
  const reveal = (placementIndex: number, bets: RoundData['bets'] = []) => {
    const { game, timeline, turn } = setup({
      viewer: BEN,
      phase: 'revealed',
      round: { placementIndex, bets },
    })
    const card: CardData = {
      _id: 'card' as Id<'gameCards'>,
      title: 'Song',
      artistNames: ['Artist'],
      releaseYear: 1990,
      imageUrl: undefined,
      previewUrl: undefined,
      spotifyTrackId: undefined,
    }
    const result = getRoundResult(game, timeline, card)
    return { result, guide: getGuide(game, turn, result) }
  }

  it('accepts the gap between an older and a newer song', () => {
    const { result, guide } = reveal(1, [bet(BEN, 2)])
    expect(result).toMatchObject({ isCorrect: true, winningBettor: undefined })
    expect(guide).toEqual({ title: 'Spot on!', hint: 'ana keeps the card.' })
  })

  it('gives the card to a correct bet when the placement is wrong', () => {
    const { result, guide } = reveal(0, [bet(BEN, 1)])
    expect(result?.isCorrect).toBe(false)
    expect(result?.winningBettor?._id).toBe(BEN)
    expect(guide.hint).toBe('You win the card with a bet.')
  })

  it('gives the card to nobody when all are wrong', () => {
    const { result, guide } = reveal(0, [bet(BEN, 2)])
    expect(result?.winningBettor).toBeUndefined()
    expect(guide.hint).toBe('Nobody gets this card.')
  })
})
