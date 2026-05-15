const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const inputPath = path.join(__dirname, '..', 'input', 'theme-codes.txt');
const outputDir = path.join(__dirname, '..', 'output');
const outputPath = path.join(outputDir, 'themes-report.csv');
const notFoundPath = path.join(outputDir, 'themes-not-found.txt');
const excelPath = path.join(outputDir, 'themes-report.xml');
const themesUrl = 'https://app.pandai.org/mastersettings/topics';

function readThemeCodes(filePath) {
  return fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
}

function csvEscape(value) {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function xmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildExcelSheet(name, rows) {
  const rowXml = rows
    .map(
      (row) =>
        `    <Row>\n${row
          .map((cell) => `      <Cell><Data ss:Type="String">${xmlEscape(cell)}</Data></Cell>`)
          .join('\n')}\n    </Row>`
    )
    .join('\n');

  return `<Worksheet ss:Name="${xmlEscape(name)}">\n  <Table>\n${rowXml}\n  </Table>\n</Worksheet>`;
}

function buildExcelWorkbook(results, foundResults, notFoundResults) {
  const summaryRows = [
    ['Metric', 'Value'],
    ['Total checked', String(results.length)],
    ['FOUND', String(foundResults.length)],
    ['NOT FOUND', String(notFoundResults.length)],
  ];

  const resultsRows = [
    ['themeCode', 'status', 'rowText'],
    ...results.map((result) => [result.themeCode, result.status, result.rowText]),
  ];

  const notFoundRows = [
    ['themeCode'],
    ...notFoundResults.map((result) => [result.themeCode]),
  ];

  return [
    '<?xml version="1.0"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:o="urn:schemas-microsoft-com:office:office"',
    ' xmlns:x="urn:schemas-microsoft-com:office:excel"',
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:html="http://www.w3.org/TR/REC-html40">',
    buildExcelSheet('Summary', summaryRows),
    buildExcelSheet('Results', resultsRows),
    buildExcelSheet('Not Found', notFoundRows),
    '</Workbook>',
  ].join('\n');
}

async function ensureReady(page) {
  await page.goto(themesUrl, { waitUntil: 'domcontentloaded' });

  const signInVisible = await page.getByRole('heading', { name: 'Sign In' }).isVisible().catch(() => false);
  if (signInVisible) {
    throw new Error(
      'You are not signed in yet in the Chrome debug window. Log in with Google there first, then run the batch check again.'
    );
  }

  const searchBox = page.locator('input[type="search"]').first();
  await searchBox.waitFor({ state: 'visible', timeout: 30000 });
  return searchBox;
}

async function checkThemeCode(page, searchBox, themeCode) {
  await searchBox.fill('');
  await searchBox.fill(themeCode);
  await searchBox.press('Enter').catch(() => {});
  await page.waitForTimeout(1500);

  const table = page.locator('table');
  await table.waitFor({ state: 'visible', timeout: 30000 });

  const matchingCodeCell = page
    .locator('table tbody tr td')
    .filter({ hasText: new RegExp(`^${themeCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) })
    .first();

  const found = await matchingCodeCell.isVisible().catch(() => false);
  const rowText = found
    ? ((await matchingCodeCell.locator('xpath=ancestor::tr').textContent()) || '').replace(/\s+/g, ' ').trim()
    : '';

  return {
    themeCode,
    status: found ? 'FOUND' : 'NOT FOUND',
    rowText,
  };
}

async function main() {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found: ${inputPath}`);
  }

  const themeCodes = readThemeCodes(inputPath);
  if (themeCodes.length === 0) {
    throw new Error('No theme codes found in input\\theme-codes.txt');
  }

  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const context = browser.contexts()[0];
  if (!context) {
    throw new Error('No Chrome context found. Start Chrome first with: npm run chrome:debug');
  }

  const existingPages = context.pages();
  const page = existingPages.length > 0 ? existingPages[0] : await context.newPage();
  const searchBox = await ensureReady(page);

  const results = [];
  for (const themeCode of themeCodes) {
    const result = await checkThemeCode(page, searchBox, themeCode);
    results.push(result);
    console.log(`${result.themeCode}: ${result.status}`);
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const csvLines = [
    'themeCode,status,rowText',
    ...results.map((result) =>
      [result.themeCode, result.status, result.rowText].map(csvEscape).join(',')
    ),
  ];

  fs.writeFileSync(outputPath, csvLines.join('\n'), 'utf8');

  const foundResults = results.filter((result) => result.status === 'FOUND');
  const notFoundResults = results.filter((result) => result.status === 'NOT FOUND');
  const notFoundLines = notFoundResults.map((result) => result.themeCode);
  fs.writeFileSync(notFoundPath, notFoundLines.join('\n'), 'utf8');
  fs.writeFileSync(
    excelPath,
    buildExcelWorkbook(results, foundResults, notFoundResults),
    'utf8'
  );

  console.log('\nSummary:');
  console.log(`Total checked: ${results.length}`);
  console.log(`FOUND: ${foundResults.length}`);
  console.log(`NOT FOUND: ${notFoundResults.length}`);

  if (notFoundResults.length > 0) {
    console.log('\nTheme codes not found:');
    for (const result of notFoundResults) {
      console.log(`- ${result.themeCode}`);
    }
  }

  console.log(`\nReport saved to: ${outputPath}`);
  console.log(`Not found list saved to: ${notFoundPath}`);
  console.log(`Excel sheet saved to: ${excelPath}`);
  await browser.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
