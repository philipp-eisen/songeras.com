import {
  GoogleLogoIcon,
  SignOutIcon,
  VinylRecordIcon,
} from '@phosphor-icons/react'
import { Link, useRouter } from '@tanstack/react-router'
import { PlayerToken } from '@/components/player-token'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useCurrentUser } from '@/hooks/use-current-user'
import { authClient } from '@/lib/auth-client'
import { signInWithGoogle } from '@/lib/sign-in'

export function AccountMenu() {
  const router = useRouter()
  const { user, isPending, isGuest } = useCurrentUser()

  if (isPending) return <div className="h-10" />
  if (!user) {
    return (
      <Button variant="ghost" size="sm" onClick={signInWithGoogle}>
        Sign in
      </Button>
    )
  }

  const name = isGuest ? 'Guest' : user.name
  const handleSignOut = async () => {
    await authClient.signOut()
    await router.navigate({ to: '/' })
    await router.invalidate()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account"
        className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-foreground/70"
      >
        <PlayerToken name={name} seatIndex={0} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <div className="px-3 pb-2 pt-1">
          <p className="font-display text-xl">{name}</p>
          <p className="text-sm text-muted-foreground">
            {isGuest ? 'Sign in to keep your playlists' : user.email}
          </p>
        </div>
        {isGuest && (
          <DropdownMenuItem onClick={signInWithGoogle}>
            <GoogleLogoIcon weight="bold" />
            Sign in with Google
          </DropdownMenuItem>
        )}
        <DropdownMenuItem render={<Link to="/playlists" />}>
          <VinylRecordIcon weight="fill" />
          My music
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleSignOut}>
          <SignOutIcon weight="bold" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
