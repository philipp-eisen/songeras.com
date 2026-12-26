import { cleanup, render, screen } from '@testing-library/react'
import { DndContext } from '@dnd-kit/core'
import { afterEach, expect, it } from 'vitest'
import { MysteryCardStack } from '../src/components/play/mystery-card-stack'

afterEach(cleanup)

const renderStack = (disabled: boolean) =>
  render(
    <DndContext>
      <MysteryCardStack cardsRemaining={0} disabled={disabled} />
    </DndContext>,
  )

it('lets the active player drag the last card after the deck is empty', () => {
  renderStack(false)
  expect(screen.getByText('Drag to place')).toBeTruthy()
})

it('shows an empty deck when there is no card to place', () => {
  renderStack(true)
  expect(screen.getByText('No cards left')).toBeTruthy()
})
