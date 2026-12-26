import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAutoJoin } from '../src/hooks/use-auto-join'

const { joinByCode, signInAnonymously, session } = vi.hoisted(() => ({
  joinByCode: vi.fn(),
  signInAnonymously: vi.fn(),
  session: { data: null as null | { user: { email: string } } },
}))

vi.mock('convex/react', () => ({ useMutation: () => joinByCode }))
vi.mock('../src/lib/auth-client', () => ({
  authClient: {
    useSession: () => ({ data: session.data, isPending: false }),
    signIn: { anonymous: signInAnonymously },
  },
}))

beforeEach(() => {
  session.data = { user: { email: 'player@example.com' } }
  joinByCode.mockReset().mockResolvedValue(null)
  signInAnonymously.mockReset().mockResolvedValue(null)
})
afterEach(cleanup)

it('joins as a guest when a new user opens the link', async () => {
  session.data = null
  const { result } = renderHook(() => useAutoJoin('ABC123', false))
  expect(result.current.isJoining).toBe(true)
  await waitFor(() => expect(result.current.isJoining).toBe(false))
  expect(signInAnonymously).toHaveBeenCalledOnce()
  expect(joinByCode).toHaveBeenCalledExactlyOnceWith({ joinCode: 'ABC123' })
})

it('reports why the user cannot join', async () => {
  joinByCode.mockRejectedValue(new Error('Game already started'))
  const { result } = renderHook(() => useAutoJoin('ABC123', false))
  await waitFor(() => expect(result.current.error).toBe('Game already started'))
  expect(result.current.isJoining).toBe(false)
})

it('does not join again after the player leaves', async () => {
  const { result, rerender } = renderHook(
    ({ isInGame }) => useAutoJoin('ABC123', isInGame),
    { initialProps: { isInGame: true } },
  )
  rerender({ isInGame: false })
  await Promise.resolve()
  expect(result.current.isJoining).toBe(false)
  expect(joinByCode).not.toHaveBeenCalled()
})
