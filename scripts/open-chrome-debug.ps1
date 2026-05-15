$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$profilePath = Join-Path $PSScriptRoot "..\chrome-profile"
$targetUrl = "https://app.pandai.org/mastersettings/topics"

if (-not (Test-Path -LiteralPath $chromePath)) {
  Write-Error "Chrome was not found at $chromePath"
  exit 1
}

if (-not (Test-Path -LiteralPath $profilePath)) {
  New-Item -ItemType Directory -Path $profilePath | Out-Null
}

Start-Process -FilePath $chromePath -ArgumentList @(
  "--remote-debugging-port=9222",
  "--user-data-dir=$profilePath",
  $targetUrl
)

Write-Host "Chrome debug window opened."
Write-Host "Log in with Google manually in that Chrome window if needed."
Write-Host "Then come back here and run: npm run check:themes"
