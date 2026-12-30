import { Link } from 'react-router';
import { Button } from '@/shared/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/ui/empty';

export function NotBuiltYetPage() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>This page is not built yet</EmptyTitle>
        <EmptyDescription>Ticket details and forms arrive in the next stage.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link to="/tickets">Back to tickets</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
