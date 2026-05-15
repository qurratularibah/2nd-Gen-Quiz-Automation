// Minimal Playwright Test config so the VS Code Playwright extension
// can discover tests and use Record New / Pick Locator in this repo.
/** @type {import('@playwright/test').PlaywrightTestConfig} */
module.exports = {
  testDir: './tests',
  timeout: 30 * 1000,
  expect: {
    timeout: 5 * 1000,
  },
  reporter: 'list',
  use: {
    headless: false,
    viewport: { width: 1440, height: 900 },
    ignoreHTTPSErrors: true,
    actionTimeout: 10 * 1000,
  },
};
