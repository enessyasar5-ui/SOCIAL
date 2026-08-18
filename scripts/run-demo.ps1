# run-demo.ps1
# Pilot demo: backend + frontend + Cloudflare tuneli tek komutla ayaga kaldirir ve
# telefonda acilabilecek https://...trycloudflare.com linkini verir.
#
# Kullanim (proje kokunde, PowerShell):
#   .\scripts\run-demo.ps1
#
# Kapatmak icin: bu pencerede Ctrl+C (tuneli durdurur), sonra acilan
# "SOCIAL backend" ve "SOCIAL frontend" pencerelerini kapat.
#
# NOT: Sirlar bu dosyada DEGIL, kok .env dosyasindan okunur (parola, JWT, Google anahtari).

$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $workspace '.env'

# --- 1) .env dosyasindaki ortam degiskenlerini yukle (parolayi kimseye gostermeden) ---
if (-not (Test-Path $envFile)) {
    Write-Host "[HATA] .env bulunamadi: $envFile" -ForegroundColor Red
    Write-Host "Once kok dizinde .env olustur (bkz. .env.example)." -ForegroundColor Yellow
    exit 1
}
Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq '' -or $line.StartsWith('#')) { return }
    $idx = $line.IndexOf('=')
    if ($idx -lt 1) { return }
    $key = $line.Substring(0, $idx).Trim()
    $val = $line.Substring($idx + 1).Trim()
    Set-Item -Path "Env:$key" -Value $val
}
if ([string]::IsNullOrWhiteSpace($env:APP_DB_PASSWORD)) {
    Write-Host "[HATA] .env icinde APP_DB_PASSWORD bos. MySQL parolasini gir." -ForegroundColor Red
    exit 1
}
Write-Host "[1/4] .env yuklendi (DB, JWT, Google anahtari ortama alindi)." -ForegroundColor Green

# --- 2) Backend'i ayri pencerede baslat (8080) ---
# Backend penceresi .env'i KENDISI okur (parola komut satirina hic yazilmaz).
$loadEnv = "Get-Content '$envFile' | ForEach-Object { `$l=`$_.Trim(); if(`$l -eq '' -or `$l.StartsWith('#')){return}; `$i=`$l.IndexOf('='); if(`$i -lt 1){return}; Set-Item -Path ('Env:'+`$l.Substring(0,`$i).Trim()) -Value `$l.Substring(`$i+1).Trim() }"
$backendCmd = "`$host.UI.RawUI.WindowTitle='SOCIAL backend'; $loadEnv; Set-Location '$workspace'; .\scripts\run-backend.ps1"
Start-Process powershell -ArgumentList '-NoExit', '-Command', $backendCmd | Out-Null
Write-Host "[2/4] Backend baslatildi (ayri pencere). MySQL'e baglanip acilmasi ~30-60 sn surer." -ForegroundColor Green

# --- 3) Frontend'i ayri pencerede baslat (5173) ---
$frontendCmd = "`$host.UI.RawUI.WindowTitle='SOCIAL frontend'; Set-Location '$workspace\frontend'; npm run dev"
Start-Process powershell -ArgumentList '-NoExit', '-Command', $frontendCmd | Out-Null
Write-Host "[3/4] Frontend baslatildi (ayri pencere, port 5173)." -ForegroundColor Green

# --- Backend 8080 hazir olana kadar bekle ---
Write-Host "      Backend'in hazir olmasi bekleniyor..." -ForegroundColor DarkGray
$ready = $false
for ($i = 0; $i -lt 90; $i++) {
    try {
        $conn = New-Object System.Net.Sockets.TcpClient
        $conn.Connect('127.0.0.1', 8080)
        if ($conn.Connected) { $ready = $true; $conn.Close(); break }
    } catch { Start-Sleep -Seconds 2 }
}
if (-not $ready) {
    Write-Host "[UYARI] Backend 8080'de 3 dakikada acilmadi. 'SOCIAL backend' penceresindeki hataya bak." -ForegroundColor Yellow
    Write-Host "        (En sik sebep: MySQL kapali ya da parola yanlis.)" -ForegroundColor Yellow
} else {
    Write-Host "      Backend hazir (8080 dinliyor)." -ForegroundColor Green
}

# --- 4) Cloudflare tuneli: 5173'u internete ac ---
Write-Host ""
Write-Host "[4/4] Cloudflare tuneli aciliyor. Birazdan asagida bir kutuda" -ForegroundColor Cyan
Write-Host "      https://...trycloudflare.com  linki cikacak." -ForegroundColor Cyan
Write-Host "      >>> O linki telefonunda ac. Demo login'ler icin ekibe sor. <<<" -ForegroundColor Cyan
Write-Host "      (Durdurmak icin bu pencerede Ctrl+C)" -ForegroundColor DarkGray
Write-Host ""
cloudflared tunnel --url http://localhost:5173
