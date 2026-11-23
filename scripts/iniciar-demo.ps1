param(
    [int]$Port = 3000,
    [switch]$Rebuild
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$frontendDir = Join-Path $repoRoot 'frontend'
$backendDir = Join-Path $repoRoot 'backend'
$distIndex = Join-Path $frontendDir 'dist\index.html'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host 'Error: Docker no esta instalado o no se encuentra en el PATH.' -ForegroundColor Red
    exit 1
}

Write-Host 'Verificando servicios de Docker...'
Push-Location $repoRoot
try {
    $null = docker info 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Error: Docker no esta en ejecucion. Inicie Docker Desktop e intente nuevamente.' -ForegroundColor Red
        exit 1
    }

    docker compose up -d
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Error: no se pudieron iniciar los contenedores con docker compose up -d.' -ForegroundColor Red
        exit 1
    }
}
finally {
    Pop-Location
}

if ($Rebuild -or -not (Test-Path $distIndex)) {
    Write-Host 'Compilando el panel web (frontend)...'
    Push-Location $frontendDir
    try {
        npm install
        if ($LASTEXITCODE -ne 0) {
            Write-Host 'Error: fallo npm install en frontend/.' -ForegroundColor Red
            exit 1
        }

        npm run build
        if ($LASTEXITCODE -ne 0) {
            Write-Host 'Error: fallo npm run build en frontend/.' -ForegroundColor Red
            exit 1
        }
    }
    finally {
        Pop-Location
    }
}

$psExe = if (Get-Command pwsh -ErrorAction SilentlyContinue) { 'pwsh' } else { 'powershell.exe' }
Write-Host 'Iniciando el servidor backend en una nueva ventana...'
Start-Process -FilePath $psExe -WorkingDirectory $backendDir -ArgumentList @('-NoExit', '-Command', 'npm start') | Out-Null

$healthUrl = "http://localhost:$Port/health"
$ready = $false
$deadline = (Get-Date).AddSeconds(30)

Write-Host "Esperando a que el backend responda en $healthUrl ..."
while ((Get-Date) -lt $deadline) {
    try {
        $resp = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 2
        if ($resp.StatusCode -eq 200) {
            $ready = $true
            break
        }
    }
    catch {
        Start-Sleep -Milliseconds 500
    }
}

if (-not $ready) {
    Write-Host "Error: el backend no respondio en $healthUrl dentro de 30 segundos." -ForegroundColor Red
    exit 1
}

Write-Host 'Backend listo. Iniciando el tunel publico...'
& (Join-Path $PSScriptRoot 'iniciar-tunel.ps1') -Port $Port
