import { Link } from '@tanstack/react-router'
import { AccountMenu } from '@/components/account-menu'
import { Wordmark } from '@/components/wordmark'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

interface PageProps {
  children: ReactNode
  /** The title screen shows a large logo instead */
  hideLogo?: boolean
  className?: string
}

/** The frame of every screen except the game table. */
export function Page({ children, hideLogo = false, className }: PageProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
        {hideLogo ? (
          <span />
        ) : (
          <Link to="/" aria-label="Home">
            <Wordmark className="text-2xl sm:text-3xl" />
          </Link>
        )}
        <AccountMenu />
      </header>
      <main
        className={cn(
          'mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-10 sm:px-6',
          className,
        )}
      >
        {children}
      </main>
    </div>
  )
}
