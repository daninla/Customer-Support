import { expect, test } from '@playwright/test';
import { chooseOption, createTicket, signInAs } from './support/actions';

test('an admin creates, edits, assigns, finds and deletes a ticket', async ({ page }) => {
  const title = `Admin scenario ${Date.now()}`;
  const editedTitle = `${title} edited`;
  await signInAs(page, 'Iryna Shevchenko');
  await createTicket(page, title, 'Maksym Bondar');

  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Title').fill(editedTitle);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('edited title')).toBeVisible();

  await chooseOption(page, 'Assignee', 'Sofia Melnyk');
  await expect(
    page.getByText('reassigned the ticket from Maksym Bondar to Sofia Melnyk'),
  ).toBeVisible();

  await page.goto(`/tickets?search=${encodeURIComponent(editedTitle)}`);
  const ticketRow = page.getByRole('row').filter({ hasText: editedTitle });
  await expect(ticketRow).toContainText('Sofia Melnyk');

  await ticketRow.getByRole('link', { name: editedTitle }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete ticket' }).click();

  await expect(page).toHaveURL(/\/tickets$/);
  await page.goto(`/tickets?search=${encodeURIComponent(editedTitle)}`);
  await expect(page.getByText(editedTitle)).toHaveCount(0);
});
