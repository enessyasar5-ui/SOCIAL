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

& $mavenScript @mavenArgs
exit $LASTEXITCODE
