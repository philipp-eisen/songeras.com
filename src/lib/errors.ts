import { ConvexError } from 'convex/values'

/**
 * Get the text to show for an error. In production, Convex hides the message
 * of all errors except `ConvexError`.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ConvexError && typeof error.data === 'string') {
    return error.data
  }
  return error instanceof Error ? error.message : fallback
}
