const { chromium } = require('playwright');

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function main() {
  const cliThemeCode = process.argv[2];
  const themeCode = cliThemeCode || process.env.THEME_CODE || 'BC-02';
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');

  const context = browser.contexts()[0];
  if (!context) {
    throw new Error('No Chrome context found. Start Chrome first with: npm run chrome:debug');
  }

  const existingPages = context.pages();
  const page = existingPages.length > 0 ? existingPages[0] : await context.newPage();

  await page.goto('https://app.pandai.org/mastersettings/topics', { waitUntil: 'domcontentloaded' });

  const signInVisible = await page.getByRole('heading', { name: 'Sign In' }).isVisible().catch(() => false);
  if (signInVisible) {
    throw new Error(
      'You are not signed in yet in the Chrome debug window. Log in with Google there first, then run the check again.'
    );
  }

  const searchBox = page.locator('input[type="search"]').first();
  await searchBox.waitFor({ state: 'visible', timeout: 30000 });
  await searchBox.fill('');
  await searchBox.fill(themeCode);
  await searchBox.press('Enter').catch(() => {});

  const table = page.locator('table');
  await table.waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1500);

  const matchingCodeCell = page
    .locator('table tbody tr td')
    .filter({ hasText: new RegExp(`^${escapeRegex(themeCode)}$`) })
    .first();
  const foundByCell = await matchingCodeCell.isVisible().catch(() => false);

  if (!foundByCell) {
    const tableText = (await table.textContent()) || '';
    const currentUrl = page.url();
    throw new Error(
      `Theme code ${themeCode} was not found in Themes list.\nCurrent URL: ${currentUrl}\nTable text seen: ${tableText.slice(0, 500)}`
    );
  }

  console.log(`PASS: Theme code ${themeCode} was found in Pandai Themes list.`);
  await browser.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
