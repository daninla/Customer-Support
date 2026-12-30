import { LayoutDashboardIcon, LifeBuoyIcon, TicketIcon, UsersIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';
import { useCurrentUser } from '@/services/auth.service';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/ui/sidebar';

const EVERYONES_ENTRIES = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboardIcon },
  { to: '/tickets', label: 'Tickets', Icon: TicketIcon },
];
const ADMIN_ENTRIES = [...EVERYONES_ENTRIES, { to: '/team', label: 'Team', Icon: UsersIcon }];

export function AppSidebar() {
  const { pathname } = useLocation();
  const { setOpenMobile: setIsPhoneMenuOpen } = useSidebar();
  const { data: currentUser } = useCurrentUser();
  const navigationEntries = currentUser?.role === 'ADMIN' ? ADMIN_ENTRIES : EVERYONES_ENTRIES;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex h-8 items-center gap-2 overflow-hidden px-2 font-semibold whitespace-nowrap">
          <LifeBuoyIcon className="size-4 shrink-0" aria-hidden />
          <span className="group-data-[collapsible=icon]:hidden">Support Desk</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          <SidebarGroup>
            <SidebarMenu>
              {navigationEntries.map(({ to, label, Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    asChild
                    tooltip={label}
                    // Every address starts with "/", so the dashboard is active on its own address only.
                    isActive={to === '/' ? pathname === to : pathname.startsWith(to)}
                    className="data-active:bg-primary data-active:text-primary-foreground data-active:focus-visible:ring-foreground"
                  >
                    <NavLink to={to} onClick={() => setIsPhoneMenuOpen(false)}>
                      <Icon aria-hidden />
                      <span>{label}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
