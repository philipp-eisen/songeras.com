import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import { buttonVariants } from '@/components/ui/button'

interface PlaylistHeaderProps {
  name: string
}

export function PlaylistHeader({ name }: PlaylistHeaderProps) {
  return (
    <div className="flex items-center gap-3">
      <Link
        to="/playlists"
        aria-label="Back to playlists"
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <ArrowLeftIcon weight="duotone" className="size-5" />
      </Link>
      <h1 className="min-w-0 flex-1 truncate text-xl font-bold sm:text-2xl">
        {name}
      </h1>
    </div>
  )
}
