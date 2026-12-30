import { MAXIMUM_SEARCH_LENGTH } from '@support-desk/shared';
import { SearchIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation } from 'react-router';
import { Input } from '@/shared/ui/input';

const SEARCH_DELAY_IN_MILLISECONDS = 300;

interface TicketSearchInputProps {
  appliedSearch: string;
  onSearch: (searchText: string) => void;
}

export function TicketSearchInput({ appliedSearch, onSearch }: TicketSearchInputProps) {
  const location = useLocation();
  const navigationState = location.state as { areFiltersCleared?: boolean } | null;
  // Each navigation has its own key, which tells one "Clear filters" from the next.
  const clearingKey = navigationState?.areFiltersCleared ? location.key : undefined;
  const [typedText, setTypedText] = useState(appliedSearch);
  const [submittedText, setSubmittedText] = useState<string>();
  const [lastSeen, setLastSeen] = useState({ appliedSearch, clearingKey });

  // The URL wins when it changes on its own: back, forward or "Clear filters". When it merely
  // catches up with our own search, the user may already have typed further.
  const isNewClear = clearingKey !== undefined && clearingKey !== lastSeen.clearingKey;
  if (appliedSearch !== lastSeen.appliedSearch || isNewClear) {
    setLastSeen({ appliedSearch, clearingKey });
    setSubmittedText(undefined);
    if (isNewClear || appliedSearch !== submittedText) setTypedText(appliedSearch);
  }

  // An effect event sees the filters as they are when the delay ends, not when typing stopped.
  const applySearch = useEffectEvent(onSearch);

  useEffect(() => {
    if (typedText === appliedSearch) return;
    const timer = setTimeout(() => {
      setSubmittedText(typedText);
      applySearch(typedText);
    }, SEARCH_DELAY_IN_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [typedText, appliedSearch]);

  return (
    <div className="relative w-full @lg:w-64">
      <SearchIcon
        className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        aria-label="Search tickets"
        placeholder="Title or customer email"
        maxLength={MAXIMUM_SEARCH_LENGTH}
        className="pl-8"
        value={typedText}
        onChange={(event) => setTypedText(event.target.value)}
      />
    </div>
  );
}
