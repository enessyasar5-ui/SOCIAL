param(
    [string]$ArgsLine = ''
)

$workspace = Split-Path -Parent $PSScriptRoot
$mavenScript = Join-Path $PSScriptRoot 'maven.ps1'

if (-not (Test-Path $mavenScript)) {
    throw 'scripts\maven.ps1 was not found.'
}

if ([string]::IsNullOrWhiteSpace($env:APP_DB_PASSWORD)) {
    Write-Host '[ERROR] APP_DB_PASSWORD is not set. Backend MySQL baglantisi parola olmadan acilamadi.' -ForegroundColor Red
    Write-Host 'PowerShell ornegi:' -ForegroundColor Yellow
    Write-Host "  `$env:APP_DB_PASSWORD='mysql-parolan'" -ForegroundColor Yellow
    exit 1
}

$mavenArgs = @('spring-boot:run')
if ($ArgsLine) {
    $mavenArgs += "-Dspring-boot.run.arguments=$ArgsLine"
}

# TLS: Windows kok sertifika deposunu kullan. Bazi makinelerde antivirus/kurumsal
# proxy HTTPS trafigini kesip kendi kok CA'si ile yeniden imzaliyor; bu CA Windows
# deposunda var ama Java'nin cacerts'inde yok. O yuzden routes.googleapis.com'a
# yapilan cagrilar "PKIX path building failed" ile patlayip rota fallback'e dusuyordu.
# Windows-ROOT, interception olmayan makinelerde de standart genel CA'lari icerdigi
# icin zararsizdir.
$jvmArguments = '-Djavax.net.ssl.trustStoreType=Windows-ROOT'
$mavenArgs += "-Dspring-boot.run.jvmArguments=$jvmArguments"

& $mavenScript @mavenArgs
exit $LASTEXITCODE
