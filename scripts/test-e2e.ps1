<#
.SYNOPSIS
  Uctan uca (Playwright) testler: gercek tarayicida kullanici gibi tiklar.

.DESCRIPTION
  Test backend'i (8091, social_db_e2e) ve on yuzu (5174) kendisi acar, bitince kapatir.
  Gelistirme ortamin (8080/5173) acik kalabilir; cakismaz.
  Ilk seferde Chromium indirilir (~150 MB, bir kez).

  Kullanim (proje kokunde):
    .\scripts\test-e2e.ps1            # arka planda calisir, sonunda rapor
    .\scripts\test-e2e.ps1 -Headed    # tarayiciyi ekranda izle
#>
param([switch]$Headed)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "1/3 Backend jar derleniyor..." -ForegroundColor Cyan
& .\scripts\maven.ps1 -q -DskipTests package
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2/3 Playwright + Chromium hazirlaniyor..." -ForegroundColor Cyan
Set-Location (Join-Path $root "e2e")
if (-not (Test-Path node_modules)) { npm ci --no-audit --no-fund }
npx playwright install chromium

Write-Host "3/3 Testler calisiyor..." -ForegroundColor Cyan
if ($Headed) { npx playwright test --headed } else { npx playwright test }
$code = $LASTEXITCODE
if ($code -ne 0) {
    Write-Host "Kirilan test var. Rapor (video + ekran goruntusu):  cd e2e; npx playwright show-report" -ForegroundColor Yellow
}
exit $code
