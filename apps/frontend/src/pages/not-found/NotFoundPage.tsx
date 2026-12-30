import { Link } from 'react-router';
import { Button } from '@/shared/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/ui/empty';

export function NotFoundPage() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>Page not found</EmptyTitle>
        <EmptyDescription>There is nothing at this address.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link to="/tickets">Back to tickets</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
