import { LifeBuoyIcon, TicketIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';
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

// Dashboard and Team join this list together with their pages.
const NAVIGATION_ENTRIES = [{ to: '/tickets', label: 'Tickets', Icon: TicketIcon }];

export function AppSidebar() {
  const { pathname } = useLocation();
  const { setOpenMobile: setIsPhoneMenuOpen } = useSidebar();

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
              {NAVIGATION_ENTRIES.map(({ to, label, Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    asChild
                    tooltip={label}
                    isActive={pathname.startsWith(to)}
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
