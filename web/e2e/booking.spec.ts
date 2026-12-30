import { expect, test } from '@playwright/test';

test('student1 logs in, books equipment and sees it in the list', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/); // middleware redirect

  await page.getByLabel('Username').fill('student1');
  await page.getByLabel('Password').fill('pass1234');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  const submit = page.getByRole('button', { name: 'Request loan' });
  await expect(submit).toBeEnabled(); // existing loans have loaded
  const rows = page.getByRole('list', { name: 'My loans' }).getByRole('listitem');
  const before = await rows.count();

  await page.getByLabel('Equipment').selectOption({ label: await firstAvailable(page) });
  const due = new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-CA');
  await page.getByLabel('Return date').fill(due);
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST');
  await submit.click();
  expect((await saved).status()).toBe(201);
  await expect(page.getByText('Loan requested')).toBeVisible();
  await expect(page.getByLabel('Equipment')).toHaveValue(''); // form cleared

  await page.reload(); // prove it is stored, not only optimistic
  await expect(rows).toHaveCount(before + 1);
  await expect(rows.first().locator('time')).toHaveAttribute('datetime', due);
});

test('the chosen item survives the login redirect', async ({ page }) => {
  await page.goto('/dashboard?resource=1');
  await page.getByLabel('Username').fill('student1');
  await page.getByLabel('Password').fill('pass1234');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard\?resource=1$/);
  await expect(page.getByLabel('Equipment')).toHaveValue('1');
});

async function firstAvailable(page: import('@playwright/test').Page) {
  const options = page.getByLabel('Equipment').locator('option');
  await expect(options.nth(1)).toBeAttached();
  const label = (await options.allTextContents()).slice(1).find((t) => !t.includes('(0 left)'));
  if (!label) throw new Error('No equipment has units left: run "npm run seed" in server/');
  return label;
}
