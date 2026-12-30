import { Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useSidebarStore } from '@/shared/stores/sidebar.store';
import { SidebarInset, SidebarProvider } from '@/shared/ui/sidebar';
import { Spinner } from '@/shared/ui/spinner';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';

export function AppLayout() {
  const { isSidebarOpen, setSidebarOpen } = useSidebarStore();

  return (
    <SidebarProvider open={isSidebarOpen} onOpenChange={setSidebarOpen}>
      <ScrollRestoration />
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <TopBar />
        <div className="@container flex flex-col gap-4 p-4">
          <Suspense fallback={<Spinner className="mx-auto size-6" />}>
            <Outlet />
          </Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
