import { Notice } from '@/components/notice'

export function PendingFallback() {
  return (
    <div className="flex min-h-dvh">
      <Notice title="Loading..." isLoading />
    </div>
  )
}
