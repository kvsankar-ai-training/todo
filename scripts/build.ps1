<#
.SYNOPSIS
    BUILD stage: produce a versioned, self-contained release package.

.DESCRIPTION
    Builds the frontend (Vite) and assembles an immutable artifact containing
    the backend source, the built frontend, and the run scripts, then zips it
    to dist/todo-app-<version>.zip.

    This does NOT touch any server. To run the app, copy the zip to the target
    host, unzip it, and run the in-package ./scripts/deploy.ps1 (the RUN stage).

.EXAMPLE
    ./scripts/build.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$RepoRoot    = Split-Path -Parent $PSScriptRoot
$BackendDir  = Join-Path $RepoRoot 'backend'
$FrontendDir = Join-Path $RepoRoot 'frontend'
$DistDir     = Join-Path $RepoRoot 'dist'
$StageRoot   = Join-Path $RepoRoot 'build'

# --- Version (single source of truth: backend/pyproject.toml) ---------------
$pyproject = Get-Content (Join-Path $BackendDir 'pyproject.toml') -Raw
if ($pyproject -notmatch '(?m)^\s*version\s*=\s*"([^"]+)"') {
    throw 'Could not read version from backend/pyproject.toml'
}
$Version = $Matches[1].Trim()
if ([string]::IsNullOrWhiteSpace($Version)) {
    throw 'Version in backend/pyproject.toml is empty.'
}
$Name    = "todo-app-$Version"

Write-Host "==> Building $Name" -ForegroundColor Cyan

# --- Frontend build ---------------------------------------------------------
Write-Host '==> Frontend: install + build (Vite)...' -ForegroundColor Cyan
Push-Location $FrontendDir
try {
    if (Test-Path (Join-Path $FrontendDir 'package-lock.json')) { npm ci } else { npm install }
    npm run build
}
finally {
    Pop-Location
}

# --- Assemble the staging tree ----------------------------------------------
Write-Host '==> Assembling package...' -ForegroundColor Cyan
$Stage = Join-Path $StageRoot $Name
if (Test-Path $Stage) { Remove-Item $Stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $Stage, (Join-Path $Stage 'backend'),
    (Join-Path $Stage 'frontend'), (Join-Path $Stage 'scripts') | Out-Null

# Backend source only (no .venv, db, caches).
foreach ($item in 'main.py', 'pyproject.toml', 'uv.lock') {
    $src = Join-Path $BackendDir $item
    if (Test-Path $src) { Copy-Item $src (Join-Path $Stage 'backend') }
}

# Built frontend (static files only).
Copy-Item (Join-Path $FrontendDir 'dist') (Join-Path $Stage 'frontend\dist') -Recurse

# Run scripts shipped inside the package.
foreach ($item in 'deploy.ps1', 'deploy.sh', 'servers.ps1', 'servers.sh') {
    Copy-Item (Join-Path $PSScriptRoot $item) (Join-Path $Stage 'scripts')
}

Set-Content -Path (Join-Path $Stage 'VERSION') -Value $Version

# --- Zip it -----------------------------------------------------------------
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null
$Zip = Join-Path $DistDir "$Name.zip"
if (Test-Path $Zip) { Remove-Item $Zip -Force }
Compress-Archive -Path $Stage -DestinationPath $Zip

Write-Host "Package created: $Zip" -ForegroundColor Green
Write-Host 'Deploy it with: unzip, then ./scripts/deploy.ps1 (inside the package).'

