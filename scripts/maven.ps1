param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$MavenArgs
)

$workspace = Split-Path -Parent $PSScriptRoot

if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    $preferredJdk21 = 'C:\Users\KOC\.jdks\openjdk-21'
    if (Test-Path (Join-Path $preferredJdk21 'bin\java.exe')) {
        $env:JAVA_HOME = $preferredJdk21
    }
}

if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    $microsoftJdk21 = 'C:\Program Files\Microsoft\jdk-21.0.10.7-hotspot'
    if (Test-Path (Join-Path $microsoftJdk21 'bin\java.exe')) {
        $env:JAVA_HOME = $microsoftJdk21
    }
}

if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    $ideaJbr = 'C:\Program Files\JetBrains\IntelliJ IDEA 2025.3.2\jbr'
    if (Test-Path (Join-Path $ideaJbr 'bin\java.exe')) {
        $env:JAVA_HOME = $ideaJbr
    }
}

if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    throw 'JAVA_HOME is not set and IntelliJ JBR could not be found.'
}

$env:Path = "$env:JAVA_HOME\bin;$env:Path"

$mavenCmd = $env:MAVEN_CMD
if (-not $mavenCmd) {
    $ideaMaven = 'C:\Program Files\JetBrains\IntelliJ IDEA 2025.3.2\plugins\maven\lib\maven3\bin\mvn.cmd'
    if (Test-Path $ideaMaven) {
        $mavenCmd = $ideaMaven
    }
}

if (-not $mavenCmd -or -not (Test-Path $mavenCmd)) {
    throw 'Maven command was not found. Set MAVEN_CMD or install Maven.'
}

& $mavenCmd @MavenArgs
exit $LASTEXITCODE
