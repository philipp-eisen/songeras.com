import {
  GameControllerIcon,
  HouseIcon,
  PlaylistIcon,
} from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { AppLogo } from '@/components/app-logo'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { UserMenu } from '@/components/user-menu'
import type { Icon } from '@phosphor-icons/react'

const menuItems: Array<{ title: string; url: string; icon: Icon }> = [
  {
    title: 'Home',
    url: '/',
    icon: HouseIcon,
  },
  {
    title: 'My Games',
    url: '/games',
    icon: GameControllerIcon,
  },
  {
    title: 'Playlists',
    url: '/playlists',
    icon: PlaylistIcon,
  },
]

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link to="/" />}>
              <figure className="flex aspect-square size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <AppLogo size="80%" />
              </figure>
              <article className="flex flex-col gap-0.5 leading-none">
                <span className="font-semibold">Song Eras</span>
                <span className="text-xs text-muted-foreground">
                  When was it released?
                </span>
              </article>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton render={<Link to={item.url} />}>
                    <item.icon weight="duotone" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <UserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
