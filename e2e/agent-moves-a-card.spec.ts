import { expect, test, type Page } from '@playwright/test';
import { createTicket, signInAs } from './support/actions';

async function dragCardTo(page: Page, ticketNumber: string, columnName: string) {
  const handle = page.getByRole('button', { name: `Drag ${ticketNumber}` });
  const column = page.getByRole('region', { name: columnName, exact: true });
  const handleBox = await handle.boundingBox();
  const columnBox = await column.boundingBox();
  if (!handleBox || !columnBox) throw new Error('The card or the column is not on screen');

  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(columnBox.x + columnBox.width / 2, columnBox.y + 100, { steps: 15 });
  await page.mouse.up();
}

test('an agent moves a card only where the status may go', async ({ page }) => {
  const title = `Board scenario ${Date.now()}`;
  await signInAs(page, 'Andrii Tkachenko');
  await createTicket(page, title);
  const ticketNumber = (
    await page
      .getByText(/TKT-\d+/)
      .first()
      .innerText()
  ).match(/TKT-\d+/)![0];
  await page.goto(`/tickets?view=board&search=${encodeURIComponent(title)}`);
  const columnNamed = (name: string) => page.getByRole('region', { name, exact: true });
  await expect(columnNamed('Open')).toContainText(title);

  await dragCardTo(page, ticketNumber, 'Closed');
  await expect(columnNamed('Open')).toContainText(title);
  await expect(columnNamed('Closed')).not.toContainText(title);

  await dragCardTo(page, ticketNumber, 'In progress');
  await expect(columnNamed('In progress')).toContainText(title);
  await page.reload();
  await expect(columnNamed('In progress')).toContainText(title);
});
