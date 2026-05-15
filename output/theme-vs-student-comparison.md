# Theme List vs Student View Comparison

## Summary

- Theme List check confirms all current BM rows below are `FOUND`
- Student View verification now confirms the chapter and first two subchapters are visible
- `BM-01-01-03` and `BM-01-01-04` are still not visible in the verified student view
- Old student batch script results were less reliable than the later screenshot and Playwright verification

## Comparison

| Code | Level | Theme List | Student View | Theme List Name | Student View Name | Remarks |
| --- | --- | --- | --- | --- | --- | --- |
| BM-01-01 | Chapter | FOUND | FOUND | Kemahiran Mendengar dan Bertutur | Kemahiran Mendengar dan Bertutur | Chapter is visible in student view based on screenshot and Playwright test flow |
| BM-01-01-01 | Subchapter | FOUND | FOUND | Sebutan Bunyi Bahasa | Sebutan Bunyi Bahasa | Visible in student view based on screenshot and Playwright verification |
| BM-01-01-02 | Subchapter | FOUND | FOUND | Memberikan Respons | Memberikan Respons | Visible in student view based on screenshot and Playwright verification |
| BM-01-01-03 | Subchapter | FOUND | NOT FOUND | Bahasa Bertatasusila | - | Exists in Theme List but was not visible in the verified student view |
| BM-01-01-04 | Subchapter | FOUND | NOT FOUND | Menyampaikan Maklumat dan Idea | - | Exists in Theme List but was not visible in the verified student view |

## Notes

- Theme List source: `output/themes-report.csv`
- Student View source: screenshot verification and Playwright test on `tests/test-1.spec.ts`
- Student mapping source: `input/student-theme-map.csv`
