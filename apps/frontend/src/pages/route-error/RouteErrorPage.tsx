import { Button } from '@/shared/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/ui/empty';

/**
 * Shown when a page cannot be drawn, most often because a new release replaced its file.
 * Only a reload helps then: React remembers that a lazy page failed to load.
 */
export function RouteErrorPage() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>This page could not be shown</EmptyTitle>
        <EmptyDescription>
          The application may have been updated. Reload the page to get the latest version.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={() => window.location.reload()}>Reload page</Button>
      </EmptyContent>
    </Empty>
  );
}
