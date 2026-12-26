import { HouseIcon, QuestionIcon } from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { Rules } from '@/components/how-to-play'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import type { ReactNode } from 'react'

/** The bar above a game. The game stays open when a player goes home. */
export function GameBar({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-18 shrink-0 items-center justify-between gap-2 px-2 sm:gap-3 sm:px-5">
      <Link
        to="/"
        aria-label="Home"
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <HouseIcon weight="fill" />
      </Link>
      {children}
      <Dialog
        title="How to play"
        trigger={
          <Button variant="ghost" size="icon" aria-label="How to play">
            <QuestionIcon weight="bold" />
          </Button>
        }
      >
        <Rules />
      </Dialog>
    </header>
  )
}
