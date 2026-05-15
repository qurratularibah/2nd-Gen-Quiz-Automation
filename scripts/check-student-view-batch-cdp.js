const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const inputPath = path.join(__dirname, '..', 'input', 'student-theme-map.csv');
const outputDir = path.join(__dirname, '..', 'output');
const outputPath = path.join(outputDir, 'student-view-report.csv');
const notFoundPath = path.join(outputDir, 'student-view-not-found.txt');
const excelPath = path.join(outputDir, 'student-view-report.xml');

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

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current);
  return values.map((value) => value.trim());
}

function readStudentThemeMap(filePath) {
  const lines = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  if (lines.length === 0) {
    return [];
  }

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });

    return row;
  });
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
    ['subject', 'chapterCode', 'chapterName', 'subchapterCode', 'subchapterName', 'status', 'note', 'pageUrl', 'debugText'],
    ...results.map((result) => [
      result.subject,
      result.chapterCode,
      result.chapterName,
      result.subchapterCode,
      result.subchapterName,
      result.status,
      result.note,
      result.pageUrl,
      result.debugText,
    ]),
  ];

  const notFoundRows = [
    ['chapterCode', 'subchapterCode', 'subchapterName', 'note'],
    ...notFoundResults.map((result) => [
      result.chapterCode,
      result.subchapterCode,
      result.subchapterName,
      result.note,
    ]),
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

async function ensureStudentPageReady(page) {
  const signInVisible = await page.getByRole('heading', { name: 'Sign In' }).isVisible().catch(() => false);
  if (signInVisible) {
    throw new Error(
      'You are not signed in yet in the Chrome debug window. Log in to Pandai student view first, then run the student check again.'
    );
  }

  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1500);
}

async function closeInterferingOverlays(page) {
  const dismissLabels = ['Batal', 'Tutup', 'Close', 'Skip', 'Later'];

  for (const label of dismissLabels) {
    const candidates = [
      page.getByRole('button', { name: label }).first(),
      page.getByText(label, { exact: true }).first(),
    ];

    for (const candidate of candidates) {
      const visible = await candidate.isVisible().catch(() => false);
      if (visible) {
        await candidate.click().catch(() => {});
        await page.waitForTimeout(500);
      }
    }
  }
}

async function getVisibleText(page) {
  return page.evaluate(() => {
    const text = document.body ? document.body.innerText || '' : '';
    return text.replace(/\s+/g, ' ').trim();
  });
}

async function exactTextVisible(page, expectedText) {
  if (!expectedText) {
    return false;
  }

  return page
    .getByText(expectedText, { exact: true })
    .first()
    .isVisible()
    .catch(() => false);
}

function textExistsInSnapshot(fullText, expectedText) {
  if (!expectedText) {
    return false;
  }

  const escaped = expectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|\\s)${escaped}(\\s|$)`).test(fullText);
}

async function tryExpandChapter(page, chapterName) {
  const chapterLocator = page.getByText(chapterName, { exact: true }).first();
  const visible = await chapterLocator.isVisible().catch(() => false);

  if (!visible) {
    return false;
  }

  await chapterLocator.scrollIntoViewIfNeeded().catch(() => {});
  await chapterLocator.click().catch(() => {});
  await page.waitForTimeout(1000);

  const container = chapterLocator.locator('xpath=ancestor::*[self::div or self::section][1]');
  const toggles = container.locator('button, svg, [role="button"]');
  const toggleCount = await toggles.count().catch(() => 0);
  if (toggleCount > 0) {
    await toggles.first().click().catch(() => {});
    await page.waitForTimeout(1000);
  }

  return true;
}

async function checkStudentMapping(page, row) {
  await closeInterferingOverlays(page);

  let debugText = await getVisibleText(page);
  let chapterFound =
    (await exactTextVisible(page, row.chapterName)) || textExistsInSnapshot(debugText, row.chapterName);
  let subchapterFound =
    (await exactTextVisible(page, row.subchapterName)) ||
    textExistsInSnapshot(debugText, row.subchapterName);

  if (!chapterFound) {
    const chapterPicker = page.getByText('Pilih Bab', { exact: true }).first();
    const pickerVisible = await chapterPicker.isVisible().catch(() => false);
    if (pickerVisible) {
      await chapterPicker.click().catch(() => {});
      await page.waitForTimeout(1000);
      const pickerOption = page.getByText(row.chapterName, { exact: true }).first();
      const optionVisible = await pickerOption.isVisible().catch(() => false);
      if (optionVisible) {
        await pickerOption.click().catch(() => {});
        await page.waitForTimeout(1500);
      }
    }

    debugText = await getVisibleText(page);
    chapterFound =
      (await exactTextVisible(page, row.chapterName)) || textExistsInSnapshot(debugText, row.chapterName);
  }

  if (chapterFound && !subchapterFound) {
    await tryExpandChapter(page, row.chapterName);
    await closeInterferingOverlays(page);
    debugText = await getVisibleText(page);
    subchapterFound =
      (await exactTextVisible(page, row.subchapterName)) ||
      textExistsInSnapshot(debugText, row.subchapterName);
  }

  if (chapterFound && !subchapterFound) {
    const chapterBlock = page.locator(`text=${row.chapterName}`).first();
    await chapterBlock.click().catch(() => {});
    await page.waitForTimeout(1500);
    debugText = await getVisibleText(page);
    subchapterFound =
      (await exactTextVisible(page, row.subchapterName)) ||
      textExistsInSnapshot(debugText, row.subchapterName);
  }

  let status = 'FOUND';
  let note = 'Chapter and subchapter found in student view.';

  if (!chapterFound && !subchapterFound) {
    status = 'NOT FOUND';
    note = 'Chapter and subchapter were not found in student view.';
  } else if (!chapterFound) {
    status = 'NOT FOUND';
    note = 'Chapter was not found in student view.';
  } else if (!subchapterFound) {
    status = 'NOT FOUND';
    note = 'Subchapter was not found under the current student view page.';
  }

  return {
    subject: row.subject,
    chapterCode: row.chapterCode,
    chapterName: row.chapterName,
    subchapterCode: row.subchapterCode,
    subchapterName: row.subchapterName,
    status,
    note,
    pageUrl: page.url(),
    debugText: debugText.slice(0, 500),
  };
}

async function main() {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found: ${inputPath}`);
  }

  const mappings = readStudentThemeMap(inputPath);
  if (mappings.length === 0) {
    throw new Error('No rows found in input\\student-theme-map.csv');
  }

  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const context = browser.contexts()[0];
  if (!context) {
    throw new Error('No Chrome context found. Start Chrome first with: npm run chrome:debug');
  }

  const existingPages = context.pages();
  const page = existingPages.length > 0 ? existingPages[0] : await context.newPage();

  const results = [];
  let lastPageUrl = '';

  for (const row of mappings) {
    const targetUrl = row.pageUrl || page.url();
    if (targetUrl && targetUrl !== lastPageUrl) {
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
      lastPageUrl = targetUrl;
    }

    await ensureStudentPageReady(page);
    const result = await checkStudentMapping(page, row);
    results.push(result);
    console.log(
      `${result.chapterCode} / ${result.subchapterCode}: ${result.status} - ${result.note}`
    );
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const csvLines = [
    'subject,chapterCode,chapterName,subchapterCode,subchapterName,status,note,pageUrl,debugText',
    ...results.map((result) =>
      [
        result.subject,
        result.chapterCode,
        result.chapterName,
        result.subchapterCode,
        result.subchapterName,
        result.status,
        result.note,
        result.pageUrl,
        result.debugText,
      ]
        .map(csvEscape)
        .join(',')
    ),
  ];

  fs.writeFileSync(outputPath, csvLines.join('\n'), 'utf8');

  const foundResults = results.filter((result) => result.status === 'FOUND');
  const notFoundResults = results.filter((result) => result.status === 'NOT FOUND');
  const notFoundLines = notFoundResults.map(
    (result) => `${result.chapterCode},${result.subchapterCode},${result.subchapterName},${result.note}`
  );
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
  console.log(`\nReport saved to: ${outputPath}`);
  console.log(`Not found list saved to: ${notFoundPath}`);
  console.log(`Excel sheet saved to: ${excelPath}`);

  await browser.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
