import {
  CaretUpDownIcon,
  GoogleLogoIcon,
  SignOutIcon,
} from '@phosphor-icons/react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { useCurrentUser } from '@/hooks/use-current-user'
import { authClient } from '@/lib/auth-client'
import { getInitials } from '@/lib/utils'

const signInWithGoogle = () => authClient.signIn.social({ provider: 'google' })

export function UserMenu() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <UserMenuContent />
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function UserMenuContent() {
  const { user, isPending, isGuest } = useCurrentUser()

  if (isPending) {
    return (
      <SidebarMenuButton size="lg" disabled>
        <Avatar size="sm">
          <AvatarFallback>...</AvatarFallback>
        </Avatar>
        <span className="text-sm text-muted-foreground">Loading...</span>
      </SidebarMenuButton>
    )
  }

  if (!user) {
    return (
      <SidebarMenuButton size="lg" onClick={signInWithGoogle}>
        <GoogleLogoIcon weight="duotone" className="size-5" />
        <span className="font-medium">Sign in with Google</span>
      </SidebarMenuButton>
    )
  }

  const identity = isGuest ? (
    <UserIdentity name="Guest" />
  ) : (
    <UserIdentity name={user.name} email={user.email} image={user.image} />
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
          >
            {identity}
            <CaretUpDownIcon weight="duotone" className="ml-auto size-4" />
          </SidebarMenuButton>
        }
      />
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-[--trigger-width] min-w-56 rounded-lg"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2 px-1 py-1.5 font-normal">
            {identity}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {isGuest && (
          <DropdownMenuItem onClick={signInWithGoogle}>
            <GoogleLogoIcon weight="duotone" />
            Upgrade to Google
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => authClient.signOut()}>
          <SignOutIcon weight="duotone" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface UserIdentityProps {
  name: string
  email?: string
  image?: string | null
}

function UserIdentity({ name, email, image }: UserIdentityProps) {
  return (
    <>
      <Avatar size="sm">
        {image && <AvatarImage src={image} alt={name} />}
        <AvatarFallback>{getInitials(name)}</AvatarFallback>
      </Avatar>
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-semibold">{name}</span>
        {email && (
          <span className="truncate text-xs text-muted-foreground">
            {email}
          </span>
        )}
      </div>
    </>
  )
}
