# 2nd Gen Quiz Automation Project PRV

## Ringkasan Projek

Projek ini dibina untuk mengautomasikan semakan theme code dalam Pandai bagi flow 2nd Gen Quiz. Semakan dibuat menggunakan Playwright dan session login Google yang dibuka melalui Chrome debug.

Secara ringkas, projek ini ada 2 bahagian utama:

- semakan `Theme List` di bahagian admin / master settings
- semakan `Student View` di bahagian paparan pelajar dalam Pandai web

## Tujuan Projek

- semak sama ada theme code wujud dalam Theme List
- semak sama ada chapter dan subchapter berkaitan muncul dalam Student View
- hasilkan report yang mudah dibaca dalam CSV, XML, dan senarai `not found`
- kurangkan semakan manual dan risiko human error

## Teknologi Digunakan

- Node.js
- Playwright
- dotenv

## Cara Login

Untuk projek ini, login Google **tidak dibuat secara automatik** dalam browser Playwright biasa kerana Google akan block sign-in.

Cara yang digunakan ialah:

1. buka Chrome debug
2. login ke Pandai secara manual dalam Chrome itu
3. biarkan Chrome tersebut terbuka
4. skrip akan sambung menggunakan session Chrome yang sama

Command untuk buka Chrome debug:

```powershell
cd "C:\Users\qurra\OneDrive\Desktop\2nd Gen Quiz Automation Project"
& "C:\Program Files\nodejs\npm.cmd" run chrome:debug
```

## Semakan Theme List

Semakan Theme List digunakan untuk mengesahkan sama ada sesuatu theme code memang wujud dalam senarai theme di Pandai.

### Single check

Contoh:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:themes -- BM-01-01
```

### Batch check

Batch check membaca senarai code daripada fail:

`input/theme-codes.txt`

Command:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:themes:batch
```

### Output Theme List

- `output/themes-report.csv`
- `output/themes-report.xml`
- `output/themes-not-found.txt`

## Semakan Student View

Semakan Student View digunakan untuk mengesahkan sama ada chapter dan subchapter yang berkaitan memang muncul dalam paparan student di Pandai web.

Dalam Student View:

- `BM-01-01` mewakili chapter
- `BM-01-01-01` dan seterusnya mewakili subchapter

Semakan ini menggunakan fail mapping:

`input/student-theme-map.csv`

Contoh kandungan:

```csv
subject,chapterCode,chapterName,subchapterCode,subchapterName,pageUrl
Bahasa Melayu,BM-01-01,Kemahiran Mendengar dan Bertutur,BM-01-01-01,Sebutan Bunyi Bahasa,https://app.pandai.org/app/quiz/kssr-bm#chapter-kssr-y1-bm-02
```

Command:

```powershell
& "C:\Program Files\nodejs\npm.cmd" run check:student:batch
```

### Output Student View

- `output/student-view-report.csv`
- `output/student-view-report.xml`
- `output/student-view-not-found.txt`

## Logik Semakan

### Theme List

Semakan Theme List menggunakan `exact match`.

Ini penting supaya:

- `BM-01` tidak dianggap wujud hanya kerana `BM-01-01` wujud
- result lebih tepat

### Student View

Semakan Student View bergantung pada nama `chapter` dan `subchapter` yang benar-benar kelihatan pada skrin.

Ini bermaksud:

- page student mesti berada pada page yang betul
- chapter mesti dibuka / expanded
- popup atau overlay yang mengganggu perlu ditutup

## Fail Penting

- `README.md` - panduan penggunaan projek
- `PRV.md` - ringkasan projek ini
- `playwright.config.js` - config untuk Playwright / VS Code
- `scripts/check-themes-cdp.js` - single check Theme List
- `scripts/check-themes-batch-cdp.js` - batch check Theme List
- `scripts/check-student-view-batch-cdp.js` - batch check Student View
- `scripts/open-chrome-debug.ps1` - buka Chrome debug
- `tests/themes-list.spec.js` - ujian awal Theme List
- `tests/test-1.spec.ts` - ujian/student flow melalui Chrome debug session
- `input/theme-codes.txt` - senarai theme code batch Theme List
- `input/student-theme-map.csv` - mapping chapter/subchapter untuk Student View

## Launcher Mudah

Untuk elak perlu taip command PowerShell setiap kali, fail `.bat` telah disediakan:

- `Open Chrome Debug.bat`
- `Run Theme Batch Check.bat`
- `Run Student Check.bat`

## Status Semasa Yang Disahkan

### Theme List

Theme List telah disahkan menunjukkan code berikut sebagai `FOUND`:

- `BM-01-01`
- `BM-01-01-01`
- `BM-01-01-02`
- `BM-01-01-03`
- `BM-01-01-04`

### Student View

Berdasarkan screenshot dan semakan Playwright yang lebih tepat:

- `BM-01-01` = `FOUND`
- `BM-01-01-01` = `FOUND`
- `BM-01-01-02` = `FOUND`
- `BM-01-01-03` = `NOT FOUND`
- `BM-01-01-04` = `NOT FOUND`

## Fail Perbandingan

Perbandingan antara Theme List dan Student View disimpan dalam:

- `output/theme-vs-student-comparison.csv`
- `output/theme-vs-student-comparison.md`

## Nota Penting

- `.env` hanya diperlukan jika mahu guna login email/password biasa
- untuk flow sebenar projek ini, Google login melalui Chrome debug adalah kaedah utama
- batch check sentiasa membaca fail yang **betul-betul tersimpan pada disk**
- jika edit fail input tetapi result tidak berubah, semak sama ada fail sudah `save`
- report batch akan overwrite report lama dalam folder `output`

## Workflow Ringkas

1. buka Chrome debug
2. login ke Pandai secara manual
3. jalankan Theme List check atau Student View check
4. semak report dalam folder `output`

## Kesimpulan

Automation untuk Theme List sudah stabil dan boleh digunakan untuk semakan batch. Automation untuk Student View sudah sampai ke tahap pengesahan chapter dan subchapter tertentu berdasarkan paparan sebenar student web, walaupun masih ada item yang tidak muncul dalam view semasa.

Fail ini disediakan sebagai rujukan utama projek dalam bentuk yang lebih ringkas dan mudah dibaca.
