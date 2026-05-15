import { test, expect, chromium } from '@playwright/test';

test('student view BM chapter flow from existing Chrome debug session', async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const context = browser.contexts()[0];

  if (!context) {
    throw new Error('No Chrome debug context found. Open Chrome Debug first.');
  }

  const pages = context.pages();
  const page = pages.length > 0 ? pages[0] : await context.newPage();

  await page.goto('https://app.pandai.org/app/quiz/kssr-bm#chapter-kssr-y1-bm-02', {
    waitUntil: 'domcontentloaded',
  });

  const cancelButton = page.getByRole('button', { name: 'Batal' }).first();
  if (await cancelButton.isVisible().catch(() => false)) {
    await cancelButton.click().catch(() => {});
  }

  const chapterTitle = page.locator('#chapter-kssr-y1-bm-01 h4');
  await expect(chapterTitle).toBeVisible();

  const chapterTwoToggle = page.locator(
    '#chapter-kssr-y1-bm-02 > .d-flex.align-items-center.justify-content-between > .collapse-icon'
  );
  if (await chapterTwoToggle.isVisible().catch(() => false)) {
    await chapterTwoToggle.click();
  }

  await page.waitForTimeout(1000);

  await expect(page.getByText('Sebutan Bunyi Bahasa', { exact: true })).toBeVisible();
  await expect(page.getByText('Memberikan Respons', { exact: true })).toBeVisible();
  await expect(page.getByText(/Menyampaikan Maklumat.*Idea/i)).toBeVisible();

  await browser.close();
});
