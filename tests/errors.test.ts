import { ConvexError } from 'convex/values'
import { expect, it } from 'vitest'
import { getErrorMessage } from '../src/lib/errors'

it('shows the text of a backend error without its wrapper', () => {
  expect(getErrorMessage(new ConvexError('Not your turn'), 'Failed')).toBe(
    'Not your turn',
  )
  expect(getErrorMessage(new Error('Offline'), 'Failed')).toBe('Offline')
  expect(getErrorMessage('?', 'Failed')).toBe('Failed')
})
