import { expect, test } from '@playwright/test';
import { chooseOption, createTicket, signInAs, signOut } from './support/actions';

test('an agent resolves, reopens and comments on their own ticket', async ({ page }) => {
  await signInAs(page, 'Maksym Bondar');
  await createTicket(page, `Agent scenario ${Date.now()}`);

  await chooseOption(page, 'Status', 'In progress');
  await expect(page.getByText('changed status from Open to In progress')).toBeVisible();
  await chooseOption(page, 'Status', 'Resolved');

  await expect(page.getByRole('button', { name: 'Reopen ticket' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Comment' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Reopen ticket' }).click();
  await page.getByRole('textbox', { name: 'Comment' }).fill('Reopened after a new report.');
  await page.getByRole('button', { name: 'Add comment' }).click();
  await expect(page.getByText('Reopened after a new report.')).toBeVisible();

  await expect(page.getByRole('region', { name: 'History' }).getByRole('listitem')).toContainText([
    'created the ticket',
    'changed status from Open to In progress',
    'changed status from In progress to Resolved',
    'changed status from Resolved to In progress',
    'added a comment',
  ]);
});

test("an agent reads a colleague's ticket without being able to change it", async ({ page }) => {
  const title = `Colleague scenario ${Date.now()}`;
  await signInAs(page, 'Sofia Melnyk');
  await createTicket(page, title);
  await signOut(page, 'Sofia Melnyk');
  await signInAs(page, 'Maksym Bondar');

  await page.goto(`/tickets?search=${encodeURIComponent(title)}`);
  await expect(page.getByRole('link', { name: title })).toHaveCount(0);
  await page.getByRole('tab', { name: 'All tickets' }).click();
  await page.getByRole('link', { name: title }).click();

  await expect(page.getByRole('region', { name: 'Comments' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Comment' })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Status' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0);
});
