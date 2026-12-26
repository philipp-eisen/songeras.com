import {
  TRADE_COST,
  computeValidInsertionIndices,
} from '../../shared/game-rules'
import type {
  CardData,
  GameData,
  PlayerData,
  TimelineData,
} from '@/components/play/types'

export interface Turn {
  activePlayer: PlayerData
  timeline: TimelineData
  /** The current user plays this turn. A host also plays for local players. */
  isMyTurn: boolean
  /** Can reveal the song and start the next round */
  canAdvance: boolean
  /** Can place the song, or move it before the reveal */
  canPlace: boolean
  /** The player who can bet on this turn, if there is one */
  bettor: PlayerData | undefined
  /** The player who can claim a coin for the song title, if there is one */
  claimant: PlayerData | undefined
  canSkip: boolean
  canBuyCard: boolean
}

/** Describe who plays now, and what the current user can do. */
export function getTurn(
  game: GameData,
  timelines: Array<TimelineData>,
): Turn | null {
  const { phase, players, currentRound, useTokens } = game
  const activePlayer = players.find(
    ({ _id }) => _id === currentRound?.activePlayerId,
  )
  const timeline = timelines.find(
    ({ playerId }) => playerId === activePlayer?._id,
  )
  if (!activePlayer || !timeline || !currentRound) return null

  const isHost = game.isCurrentUserHost
  const isMyTurn =
    activePlayer.isCurrentUser || (activePlayer.kind === 'local' && isHost)
  const me = players.find(({ isCurrentUser }) => isCurrentUser)
  const isBeforeReveal =
    phase === 'awaitingPlacement' || phase === 'awaitingReveal'
  const hasBet = currentRound.bets.some(
    ({ bettorPlayerId }) => bettorPlayerId === me?._id,
  )
  const claimant = me ?? (isMyTurn ? activePlayer : undefined)
  const canSpend = isMyTurn && useTokens && phase === 'awaitingPlacement'

  return {
    activePlayer,
    timeline,
    isMyTurn,
    canAdvance: isMyTurn || isHost,
    canPlace: isMyTurn && isBeforeReveal,
    bettor:
      useTokens && isBeforeReveal && !isMyTurn && !hasBet && me?.tokenBalance
        ? me
        : undefined,
    claimant:
      useTokens &&
      phase === 'revealed' &&
      claimant &&
      claimant.tokenBalance < game.maxTokens &&
      !currentRound.tokenClaimers.includes(claimant._id)
        ? claimant
        : undefined,
    canSkip: canSpend && activePlayer.tokenBalance >= 1,
    canBuyCard:
      canSpend &&
      activePlayer.tokenBalance >= TRADE_COST &&
      game.deckRemaining > 0 &&
      currentRound.bets.length === 0,
  }
}

export interface RoundResult {
  card: CardData
  isCorrect: boolean
  validSlots: Array<number>
  /** The first player with a correct bet, if the placement was wrong */
  winningBettor: PlayerData | undefined
}

/** Compare the placement and the bets with the revealed song. */
export function getRoundResult(
  game: GameData,
  timeline: TimelineData,
  card: CardData,
): RoundResult | null {
  const { currentRound, players } = game
  if (currentRound?.placementIndex === undefined) return null

  const validSlots = computeValidInsertionIndices(
    timeline.cards,
    card.releaseYear,
  )
  const isCorrect = validSlots.includes(currentRound.placementIndex)
  const winningBet = isCorrect
    ? undefined
    : currentRound.bets.find(({ slotIndex }) => validSlots.includes(slotIndex))
  return {
    card,
    isCorrect,
    validSlots,
    winningBettor: players.find(
      ({ _id }) => _id === winningBet?.bettorPlayerId,
    ),
  }
}

interface Guide {
  title: string
  hint: string
}

/** Say what happens now, and what to do next. */
export function getGuide(
  game: GameData,
  turn: Turn,
  result: RoundResult | null,
): Guide {
  const { activePlayer, isMyTurn, bettor } = turn
  const isLocal = activePlayer.kind === 'local'
  const name = activePlayer.displayName

  if (game.phase === 'revealed') {
    if (!result) return { title: 'And it is...', hint: 'Look at the record.' }
    const who = isMyTurn && !isLocal ? 'You keep' : `${name} keeps`
    if (result.isCorrect) {
      return { title: 'Spot on!', hint: `${who} the card.` }
    }
    const { winningBettor } = result
    return {
      title: 'Wrong spot!',
      hint: winningBettor
        ? `${winningBettor.isCurrentUser ? 'You win' : `${winningBettor.displayName} wins`} the card with a bet.`
        : 'Nobody gets this card.',
    }
  }

  if (game.phase === 'awaitingReveal') {
    if (isMyTurn) {
      return {
        title: 'Final answer?',
        hint: 'Reveal the song, or tap another gap to move it.',
      }
    }
    return {
      title: `${name} chose a spot`,
      hint: bettor
        ? 'Is it wrong? Tap the right gap to bet 1 coin.'
        : 'Wait for the reveal.',
    }
  }

  if (isMyTurn) {
    return {
      title: isLocal ? `${name}, your turn!` : 'Your turn!',
      hint: 'When did this song come out? Drag the record to the right gap, or tap a gap.',
    }
  }
  return {
    title: `${name} is listening`,
    hint: bettor
      ? 'Do you know the year? Tap a gap to bet 1 coin.'
      : 'Listen along. Your turn comes soon.',
  }
}
