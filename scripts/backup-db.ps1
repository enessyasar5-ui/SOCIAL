<#
.SYNOPSIS
  social_db veritabaninin gunluk yedegi (mysqldump), son 14 gunu tutar.

.DESCRIPTION
  Parola .env'deki APP_DB_PASSWORD'dan okunur ve MYSQL_PWD ortam degiskeniyle verilir
  (komut satirinda gorunmez). Yedekler varsayilan olarak proje disindaki bir klasore yazilir;
  git'e girmez.

  Her gun calistirmak icin (Windows Gorev Zamanlayici, bir kez):
    schtasks /Create /SC DAILY /ST 03:30 /TN "Atla DB yedek" /TR "powershell -NoProfile -ExecutionPolicy Bypass -File C:\Users\KOC\IdeaProjects\SOCIAL\scripts\backup-db.ps1"

  Geri yukleme denemesi (ayda bir yapilmali; ayri bir test veritabanina):
    $env:MYSQL_PWD = '<parola>'
    & mysql.exe -u root -e "CREATE DATABASE social_restore_test"
    Get-Content <yedek.sql> | & mysql.exe -u root social_restore_test
#>
param(
    [string]$BackupDir = "$env:USERPROFILE\AtlaYedekler",
    [string]$Database = "social_db",
    [int]$KeepDays = 14,
    [string]$MysqlBin = "C:\Program Files\MySQL\MySQL Server 9.6\bin"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env"

if (-not $env:APP_DB_PASSWORD -and (Test-Path $envFile)) {
    foreach ($line in Get-Content $envFile) {
        if ($line -match '^\s*APP_DB_PASSWORD\s*=\s*(.*)$') {
            $env:APP_DB_PASSWORD = $Matches[1].Trim().Trim('"')
        }
    }
}
if (-not $env:APP_DB_PASSWORD) {
    throw "APP_DB_PASSWORD bulunamadi (.env ya da ortam degiskeni)."
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd_HHmm"
$target = Join-Path $BackupDir "$Database-$stamp.sql"

$env:MYSQL_PWD = $env:APP_DB_PASSWORD
try {
    & (Join-Path $MysqlBin "mysqldump.exe") -u root --single-transaction --set-gtid-purged=OFF --routines --triggers --default-character-set=utf8mb4 --result-file="$target" $Database
    if ($LASTEXITCODE -ne 0) { throw "mysqldump basarisiz (cikis kodu $LASTEXITCODE)" }
} finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

Compress-Archive -Path $target -DestinationPath "$target.zip" -Force
Remove-Item $target
Get-ChildItem $BackupDir -Filter "$Database-*.sql.zip" |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } |
    Remove-Item -Confirm:$false

Write-Output "Yedek alindi: $target.zip"
