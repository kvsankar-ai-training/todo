<#
.SYNOPSIS
    RUN stage: install dependencies and start the app from a release package.

.DESCRIPTION
    Meant to be run on the target host after extracting a todo-app-<version>.zip
    produced by build.ps1. It installs the backend's production dependencies
    with uv and starts both servers in production mode (the frontend is served
    as static files, so Node is not required at runtime).

    Requires uv on the host: https://docs.astral.sh/uv/

.EXAMPLE
    ./scripts/deploy.ps1
    ./scripts/deploy.ps1 -BackendPort 8000 -FrontendPort 8080
    ./scripts/deploy.ps1 -DbPath C:\apps\todo\data\todos.db
#>
[CmdletBinding()]
param(
    [int] $BackendPort = 8000,
    [int] $FrontendPort = 5173,

    # Persistent database location. Defaults to a data\ dir *beside* the package
    # so it is shared across releases and never overwritten by a new unzip.
    [string] $DbPath = ''
)

$ErrorActionPreference = 'Stop'

$PackageRoot = Split-Path -Parent $PSScriptRoot
$BackendDir  = Join-Path $PackageRoot 'backend'

$version = 'unknown'
$versionFile = Join-Path $PackageRoot 'VERSION'
if (Test-Path $versionFile) { $version = (Get-Content $versionFile -Raw).Trim() }

# Default the DB to <parent-of-package>\data\todos.db. Releases unzipped as
# siblings then share one persistent database outside the versioned dirs.
if (-not $DbPath) {
    $DbPath = Join-Path (Split-Path -Parent $PackageRoot) 'data\todos.db'
}
$dataDir = Split-Path -Parent $DbPath
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

Write-Host "==> Deploying todo-app $version" -ForegroundColor Cyan
Write-Host "==> Database: $DbPath" -ForegroundColor Cyan

# Install only runtime dependencies (creates backend/.venv on this host).
Write-Host '==> Backend: uv sync --no-dev...' -ForegroundColor Cyan
Push-Location $BackendDir
try {
    uv sync --no-dev
}
finally {
    Pop-Location
}

# Start both servers in production mode.
Write-Host '==> Starting servers (prod)...' -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'servers.ps1') start -Mode prod `
    -BackendPort $BackendPort -FrontendPort $FrontendPort -DbPath $DbPath

Write-Host ''
Write-Host "Deployed. Manage with: ./scripts/servers.ps1 {status|stop|restart} -Mode prod"
