<#
.SYNOPSIS
  Entegrasyon + guvenlik testleri (*IT) — gercek uygulama, AYRI test veritabani (social_db_it).

.DESCRIPTION
  Gercek social_db'ye dokunmaz. MySQL parolasi kokteki .env'den (APP_DB_PASSWORD) okunur.
  Kullanim (proje kokunde):  .\scripts\test-integration.ps1
  Rapor: target\failsafe-reports\
#>
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
& .\scripts\maven.ps1 -B verify -Pintegration "-Dtest=NoUnitTests" "-Dsurefire.failIfNoSpecifiedTests=false"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Kirilan testler: target\failsafe-reports\ klasorundeki .txt dosyalarina bak." -ForegroundColor Yellow
}
exit $LASTEXITCODE
