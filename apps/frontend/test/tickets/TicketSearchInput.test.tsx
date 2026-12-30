import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { TicketSearchInput } from '@/features/ticket-filters/TicketSearchInput';

it('keeps what was typed while its own search was being applied to the URL', async () => {
  const user = userEvent.setup();
  const onSearch = vi.fn();
  const inputWithSearch = (appliedSearch: string) => (
    <MemoryRouter>
      <TicketSearchInput appliedSearch={appliedSearch} onSearch={onSearch} />
    </MemoryRouter>
  );
  const { rerender } = render(inputWithSearch(''));
  const searchBox = screen.getByRole<HTMLInputElement>('searchbox');

  await user.type(searchBox, 'abc');
  await waitFor(() => expect(onSearch).toHaveBeenCalledWith('abc'));
  await user.type(searchBox, 'd');
  rerender(inputWithSearch('abc'));

  expect(searchBox.value).toBe('abcd');
});
