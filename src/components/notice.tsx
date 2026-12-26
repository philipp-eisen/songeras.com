import { Vinyl } from '@/components/vinyl'
import type { ReactNode } from 'react'

interface NoticeProps {
  title: string
  description?: string
  isLoading?: boolean
  /** What the user can do next */
  children?: ReactNode
}

/** A screen with one message, for loading, errors and empty results. */
export function Notice({
  title,
  description,
  isLoading = false,
  children,
}: NoticeProps) {
  return (
    <section className="m-auto flex max-w-md flex-col items-center gap-4 py-10 text-center">
      <div className="w-32">
        <Vinyl isSpinning={isLoading} />
      </div>
      <h1 className="font-display text-4xl leading-tight">{title}</h1>
      {description && <p className="text-lg">{description}</p>}
      {children}
    </section>
  )
}
