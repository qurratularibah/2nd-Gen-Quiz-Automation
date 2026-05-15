# 2nd Gen Quiz Automation Project

This project uses Playwright to check Pandai Themes list.

## First commands

If you sign in with Google, use the Chrome debug flow below and ignore `.env`.

If you sign in with email and password directly, set up `.env` first:

```powershell
cd "C:\Users\qurra\OneDrive\Desktop\2nd Gen Quiz Automation Project"
Copy-Item .env.example .env
notepad .env
& "C:\Program Files\nodejs\npm.cmd" run test:headed
```

## Helpful commands

Run the test in headed mode:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run test:headed
```

Open Playwright recorder for Themes list:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run codegen:themes
```

Open a normal Chrome window for Google login and reuse that session:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run chrome:debug
```

This step must be running first before `check:themes`. If Chrome debug is not open yet, you will get `ECONNREFUSED 127.0.0.1:9222`.

After Chrome opens, log in manually with your Google account in that same Chrome window. Keep that window open, then run the Themes check:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:themes
```

Example with a specific theme code from the command line:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:themes -- BC-02-01
```

Alternative with environment variable:

```powershell
$env:THEME_CODE="BC-02-01"
& "C:\Program Files\nodejs\npm.cmd" run check:themes
```

Run a batch Themes check from a text file:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:themes:batch
```

Run a student view batch check from a mapping file:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:student:batch
```

## Files

- `tests/themes-list.spec.js` - first Themes list check
- `input/theme-codes.txt` - list of theme codes to check in batch
- `input/student-theme-map.csv` - student view mapping for chapter and subchapter checks
- `output/themes-report.csv` - batch report generated after checking
- `output/themes-report.xml` - Excel-readable workbook with Summary, Results, and Not Found sheets
- `output/themes-not-found.txt` - list of theme codes not found in batch check
- `output/student-view-report.csv` - student view report
- `output/student-view-report.xml` - Excel-readable student view report
- `output/student-view-not-found.txt` - student view not-found list
- `package.json` - project scripts

## What to update

In `tests/themes-list.spec.js`:

- change `themeCode` if you want to search another code

In `.env`:

- set `PANDAI_EMAIL`
- set `PANDAI_PASSWORD`
- skip this if you use Google login through `npm run chrome:debug`

In `input/theme-codes.txt`:

- put one theme code per line
- example: `BC-02-01`

In `input/student-theme-map.csv`:

- put one row per student-view check
- fill `chapterCode`, `chapterName`, `subchapterCode`, and `subchapterName`
- set `pageUrl` to the Pandai student page where the chapter/subchapter should appear
