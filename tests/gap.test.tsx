import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Gap } from '../src/components/play/gap'
import type { ComponentProps } from 'react'
import type { Id } from '../convex/_generated/dataModel'

const renderGap = (props: Partial<ComponentProps<typeof Gap>>) =>
  render(
    <Gap
      slot={2}
      label="Bet after 1990"
      bettor={undefined}
      isWinningBet={false}
      {...props}
    />,
  )

afterEach(cleanup)

it('reports its slot on a tap', () => {
  const onChoose = vi.fn()
  renderGap({ onChoose })
  screen.getByRole('button', { name: 'Bet after 1990' }).click()
  expect(onChoose).toHaveBeenCalledExactlyOnceWith(2)
})

it('shows a bet, and lets the active player place the song on it', () => {
  const onChoose = vi.fn()
  renderGap({
    onChoose,
    bettor: {
      _id: 'kim' as Id<'gamePlayers'>,
      displayName: 'Kim',
      seatIndex: 1,
      kind: 'user',
      userId: 'kim',
      tokenBalance: 1,
      isHostSeat: false,
      isCurrentUser: false,
    },
  })
  expect(screen.getByText('Kim')).toBeTruthy()
  screen.getByRole('button').click()
  expect(onChoose).toHaveBeenCalledExactlyOnceWith(2)
})

it('is not a button when the user cannot choose it', () => {
  renderGap({})
  expect(screen.queryByRole('button')).toBeNull()
})
