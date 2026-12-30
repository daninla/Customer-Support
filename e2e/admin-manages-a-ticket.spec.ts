import { expect, test } from '@playwright/test';
import { chooseOption, createTicket, signInAs } from './support/actions';

test('an admin creates, assigns, finds and deletes a ticket', async ({ page }) => {
  const title = `Admin scenario ${Date.now()}`;
  await signInAs(page, 'Iryna Shevchenko');
  await createTicket(page, title);

  await chooseOption(page, 'Assignee', 'Sofia Melnyk');
  await expect(page.getByText('assigned the ticket to Sofia Melnyk')).toBeVisible();

  await page.goto(`/tickets?search=${encodeURIComponent(title)}`);
  const ticketRow = page.getByRole('row').filter({ hasText: title });
  await expect(ticketRow).toContainText('Sofia Melnyk');

  await ticketRow.getByRole('link', { name: title }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete ticket' }).click();

  await expect(page).toHaveURL(/\/tickets$/);
  await page.goto(`/tickets?search=${encodeURIComponent(title)}`);
  await expect(page.getByText(title)).toHaveCount(0);
});
