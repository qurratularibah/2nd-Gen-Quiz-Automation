require('dotenv').config();

const { test, expect } = require('@playwright/test');

test('check theme code exists in Pandai Themes list', async ({ page }) => {
  const themeCode = 'BC-02';
  const email = process.env.PANDAI_EMAIL;
  const password = process.env.PANDAI_PASSWORD;

  await page.goto('https://app.pandai.org/mastersettings/topics');

  if (await page.getByRole('heading', { name: 'Sign In' }).isVisible().catch(() => false)) {
    if (!email || !password) {
      throw new Error(
        'Pandai login required. Set PANDAI_EMAIL and PANDAI_PASSWORD before running the test.'
      );
    }

    await page.getByRole('textbox', { name: 'Email/Username' }).fill(email);
    await page.getByRole('textbox', { name: 'Password' }).fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
  }

  const searchBox = page.locator('input[type="search"]').first();
  await expect(searchBox).toBeVisible();
  await searchBox.fill(themeCode);

  await expect(page.locator('table')).toContainText(themeCode);
});
