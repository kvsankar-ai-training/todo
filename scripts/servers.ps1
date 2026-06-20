<#
.SYNOPSIS
    Start, stop, restart, or check the Todo app's backend and frontend servers.

.DESCRIPTION
    Controls two processes:
      - backend:  FastAPI via uvicorn (uv run)
      - frontend: Vite dev server (-Mode dev) or Vite preview of the built
                  dist/ (-Mode prod)

    PIDs and logs are kept in scripts/.run/. Stopping uses taskkill /T so the
    whole process tree (uvicorn's reloader, Vite's child process) is cleaned up.

.PARAMETER Action
    start | stop | restart | status

.PARAMETER Mode
    dev (default) runs the Vite dev server with hot reload and uvicorn --reload.
    prod serves the pre-built frontend (run deploy.ps1 first) and uvicorn
    without reload.

.EXAMPLE
    ./scripts/servers.ps1 start
    ./scripts/servers.ps1 status
    ./scripts/servers.ps1 restart -Mode prod
    ./scripts/servers.ps1 stop
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory, Position = 0)]
    [ValidateSet('start', 'stop', 'restart', 'status')]
    [string] $Action,

    [ValidateSet('dev', 'prod')]
    [string] $Mode = 'dev',

    [int] $BackendPort = 8000,
    [int] $FrontendPort = 5173,

    # Persistent SQLite path. When set, exported as TODO_DB_PATH so the database
    # can live outside the versioned package dir and survive across releases.
    [string] $DbPath = ''
)

$ErrorActionPreference = 'Stop'

$RepoRoot    = Split-Path -Parent $PSScriptRoot
$BackendDir  = Join-Path $RepoRoot 'backend'
$FrontendDir = Join-Path $RepoRoot 'frontend'
$RunDir      = Join-Path $PSScriptRoot '.run'

New-Item -ItemType Directory -Force -Path $RunDir | Out-Null

# Resolve the launchers up front so failures are reported clearly.
$Uv  = (Get-Command uv -ErrorAction Stop).Source

function Resolve-Npm {
    # Only dev mode needs npm; resolve it lazily so prod packages without Node
    # can still run. On Windows prefer npm.cmd over the extension-less shim.
    $npm = (Get-Command 'npm.cmd' -ErrorAction SilentlyContinue).Source
    if (-not $npm) { $npm = (Get-Command npm -ErrorAction SilentlyContinue).Source }
    if (-not $npm) { throw 'npm not found (required for -Mode dev).' }
    return $npm
}


function Get-PidFile([string] $Name) { Join-Path $RunDir "$Name.pid" }
function Get-LogFile([string] $Name) { Join-Path $RunDir "$Name.log" }


function Get-ServerPid([string] $Name) {
    # Return the live PID for a server, or $null. Cleans up stale pid files.
    $pidFile = Get-PidFile $Name
    if (-not (Test-Path $pidFile)) { return $null }

    $value = (Get-Content $pidFile -Raw).Trim()
    if (-not $value) { return $null }

    $proc = Get-Process -Id ([int] $value) -ErrorAction SilentlyContinue
    if ($null -eq $proc) {
        Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
        return $null
    }
    return [int] $value
}


function Test-PortListening([int] $Port) {
    $conn = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
    return [bool] $conn
}


function Start-Server {
    param(
        [string]   $Name,
        [string]   $WorkingDirectory,
        [string]   $FilePath,
        [string[]] $Arguments
    )

    $existing = Get-ServerPid $Name
    if ($existing) {
        Write-Host "$Name already running (PID $existing)." -ForegroundColor Yellow
        return
    }

    $logFile = Get-LogFile $Name
    $proc = Start-Process -FilePath $FilePath -ArgumentList $Arguments `
        -WorkingDirectory $WorkingDirectory -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput $logFile -RedirectStandardError "$logFile.err"

    Set-Content -Path (Get-PidFile $Name) -Value $proc.Id
    Write-Host "Started $Name (PID $($proc.Id)) -> $logFile" -ForegroundColor Green
}


function Stop-Server([string] $Name) {
    $serverPid = Get-ServerPid $Name
    if (-not $serverPid) {
        Write-Host "$Name is not running." -ForegroundColor DarkGray
        return
    }

    # /T stops the whole process tree, /F forces it.
    taskkill /PID $serverPid /T /F | Out-Null
    Remove-Item (Get-PidFile $Name) -Force -ErrorAction SilentlyContinue
    Write-Host "Stopped $Name (PID $serverPid)." -ForegroundColor Green
}


function Start-All {
    # The backend process inherits this env var; main.py reads it to locate the
    # database. Set before launching so the data dir is fixed for this release.
    if (-not $DbPath -and $Mode -eq 'prod') {
        # Match deploy's default: a data\ dir beside the package, shared across
        # releases, so a manual restart points at the same persistent DB.
        $DbPath = Join-Path (Split-Path -Parent $RepoRoot) 'data\todos.db'
    }
    if ($DbPath) {
        $env:TODO_DB_PATH = $DbPath
        Write-Host "Database: $DbPath"
    }

    # Disable the interactive API docs in production. main.py reads this env var;
    # an explicit TODO_ENABLE_DOCS set by the caller is respected.
    if ($Mode -eq 'prod' -and -not $env:TODO_ENABLE_DOCS) {
        $env:TODO_ENABLE_DOCS = '0'
        Write-Host 'API docs: disabled (prod)'
    }

    # Fail fast if the environment isn't prepared or a port is already taken, so
    # we never report a server as "Started" when it is about to die immediately.
    if (-not (Test-Path (Join-Path $BackendDir '.venv'))) {
        throw "Backend venv not found. Run ./scripts/deploy.ps1 (prod) or 'uv sync' in backend/ (dev) first."
    }
    foreach ($p in @($BackendPort, $FrontendPort)) {
        if (Test-PortListening $p) {
            throw "Port $p is already in use. Stop the other process or choose a different port."
        }
    }

    # --no-sync: run in the already-prepared venv without mutating it. Syncing
    # is the job of setup (uv sync) and deploy (uv sync --no-dev), so starting
    # never reinstalls deps or collides with the concurrent frontend start.
    $backendArgs = @('run', '--no-sync', 'uvicorn', 'main:app', '--port', "$BackendPort")
    if ($Mode -eq 'dev') { $backendArgs += '--reload' }
    Start-Server -Name 'backend' -WorkingDirectory $BackendDir -FilePath $Uv -Arguments $backendArgs

    if ($Mode -eq 'dev') {
        # Dev: Vite dev server with hot reload.
        $frontendArgs = @('run', 'dev', '--', '--port', "$FrontendPort", '--strictPort')
        Start-Server -Name 'frontend' -WorkingDirectory $FrontendDir -FilePath (Resolve-Npm) -Arguments $frontendArgs
    }
    else {
        # Prod: serve the pre-built static bundle with Python's stdlib server
        # (no Node needed at runtime). Uses the backend's uv-managed Python.
        $distDir = Join-Path $FrontendDir 'dist'
        if (-not (Test-Path $distDir)) {
            throw "frontend/dist not found at $distDir. Run ./scripts/build.ps1 first to build the frontend."
        }
        $frontendArgs = @('run', '--no-sync', '--project', $BackendDir, 'python', '-m', 'http.server', "$FrontendPort", '--directory', $distDir)
        Start-Server -Name 'frontend' -WorkingDirectory $FrontendDir -FilePath $Uv -Arguments $frontendArgs
    }

    Write-Host ''
    Write-Host "Backend:  http://localhost:$BackendPort"
    Write-Host "Frontend: http://localhost:$FrontendPort"
}


function Stop-All {
    Stop-Server 'frontend'
    Stop-Server 'backend'
}


function Show-Status {
    $rows = @(
        [pscustomobject]@{ Name = 'backend';  Port = $BackendPort },
        [pscustomobject]@{ Name = 'frontend'; Port = $FrontendPort }
    ) | ForEach-Object {
        $serverPid = Get-ServerPid $_.Name
        [pscustomobject]@{
            Server    = $_.Name
            Status    = if ($serverPid) { 'running' } else { 'stopped' }
            PID       = if ($serverPid) { $serverPid } else { '-' }
            Port      = $_.Port
            Listening = if (Test-PortListening $_.Port) { 'yes' } else { 'no' }
        }
    }
    $rows | Format-Table -AutoSize
}


switch ($Action) {
    'start' { Start-All }
    'stop' { Stop-All }
    'restart' {
        Stop-All
        Start-Sleep -Milliseconds 500   # let the ports free up
        Start-All
    }
    'status' { Show-Status }
}
