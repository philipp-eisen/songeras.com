import { useCallback, useState } from 'react'
import { getErrorMessage } from '@/lib/errors'

/** Run an async action and track its pending and error state. */
export function useAsyncAction(fallbackError: string) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null)
      setPending(true)
      try {
        await action()
      } catch (err) {
        setError(getErrorMessage(err, fallbackError))
      } finally {
        setPending(false)
      }
    },
    [fallbackError],
  )

  return { run, pending, error }
}
