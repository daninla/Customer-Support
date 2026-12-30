import { expect, type Page } from '@playwright/test';

export async function signInAs(page: Page, demoUserName: string) {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: `Sign in as ${demoUserName}` }).click();
  await expect(page.getByRole('button', { name: `Account menu of ${demoUserName}` })).toBeVisible();
}

export async function signOut(page: Page, demoUserName: string) {
  await page.getByRole('button', { name: `Account menu of ${demoUserName}` }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
}

/** Fills the new ticket form and ends on the page of the created ticket. */
export async function createTicket(page: Page, title: string, assigneeName?: string) {
  await page.goto('/tickets/new');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill('Created by a browser scenario.');
  await page.getByLabel('Customer name').fill('Olena Koval');
  await page.getByLabel('Customer email').fill('olena@example.com');
  // Only an admin is asked who takes the ticket.
  if (assigneeName) await chooseOption(page, 'Assignee', assigneeName);
  await page.getByRole('button', { name: 'Create ticket' }).click();
  await expect(page.getByRole('region', { name: 'Comments' })).toBeVisible();
}

export async function chooseOption(page: Page, selectName: string, optionName: string) {
  await page.getByRole('combobox', { name: selectName }).click();
  await page.getByRole('option', { name: optionName }).click();
}
