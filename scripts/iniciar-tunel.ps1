param(
    [int]$Port = 3000
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$logFile = Join-Path $repoRoot 'tunel.log'
$stdoutLogFile = Join-Path $env:TEMP ("taller5-tunel-stdout-$PID.log")
$urlFile = Join-Path $repoRoot 'tunel-url.txt'

if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    Write-Host 'Error: no se encontro cloudflared en el PATH.' -ForegroundColor Red
    Write-Host 'Instalelo ejecutando:'
    Write-Host '  winget install --id Cloudflare.cloudflared'
    exit 1
}

$healthUrl = "http://localhost:$Port/health"
try {
    $null = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 3
}
catch {
    Write-Warning "El servidor local no responde en $healthUrl. El tunel se iniciara de todos modos, pero verifique que el backend este en ejecucion."
}

if (Test-Path $logFile) {
    Remove-Item $logFile -Force -ErrorAction SilentlyContinue
}
if (Test-Path $stdoutLogFile) {
    Remove-Item $stdoutLogFile -Force -ErrorAction SilentlyContinue
}

Write-Host "Iniciando tunel rapido hacia http://localhost:$Port ..."

$proc = $null
try {
    $proc = Start-Process -FilePath 'cloudflared' `
        -ArgumentList @('tunnel', '--no-autoupdate', '--url', "http://localhost:$Port") `
        -PassThru `
        -NoNewWindow `
        -RedirectStandardOutput $stdoutLogFile `
        -RedirectStandardError $logFile

    $pattern = 'https://[a-z0-9-]+\.trycloudflare\.com'
    $publicUrl = $null
    $deadline = (Get-Date).AddSeconds(60)

    while ((Get-Date) -lt $deadline) {
        if ($proc.HasExited) {
            break
        }

        foreach ($candidateFile in @($logFile, $stdoutLogFile)) {
            if (Test-Path $candidateFile) {
                $content = Get-Content -Path $candidateFile -Raw -ErrorAction SilentlyContinue
                if ($content -match $pattern) {
                    $publicUrl = $Matches[0]
                    break
                }
            }
        }

        if ($publicUrl) {
            break
        }

        Start-Sleep -Milliseconds 500
    }

    if (-not $publicUrl) {
        Write-Host 'Error: no se pudo obtener la URL publica del tunel en 60 segundos.' -ForegroundColor Red
        if (Test-Path $logFile) {
            Write-Host 'Ultimas 20 lineas de tunel.log:'
            Get-Content -Path $logFile -Tail 20
        }
        exit 1
    }

    Set-Content -Path $urlFile -Value $publicUrl -Encoding UTF8

    Write-Host ''
    Write-Host '============================================================' -ForegroundColor Green
    Write-Host '  TUNEL PUBLICO ACTIVO' -ForegroundColor Green
    Write-Host '============================================================' -ForegroundColor Green
    Write-Host "  URL publica:            $publicUrl"
    Write-Host "  URL para el docente:    $publicUrl/sensor-data"
    Write-Host "  URL del panel web:      $publicUrl/"
    Write-Host '------------------------------------------------------------'
    Write-Host '  No cierre esta ventana: si el tunel se reinicia, la URL cambia.'
    Write-Host '  Presione Ctrl+C para detener el tunel.'
    Write-Host '============================================================' -ForegroundColor Green
    Write-Host ''

    while (-not $proc.HasExited) {
        Start-Sleep -Milliseconds 500
    }
}
finally {
    if ($proc -and -not $proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $stdoutLogFile) {
        Remove-Item $stdoutLogFile -Force -ErrorAction SilentlyContinue
    }
}
