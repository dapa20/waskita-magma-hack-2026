# Jalankan WASKITA: database + UI + API dalam satu perintah.
# Pemakaian:  .\run.ps1
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

Write-Host "[1/4] Menyalakan database PostGIS..." -ForegroundColor Cyan
docker compose up -d db | Out-Null

Write-Host "[2/4] Menunggu database siap..." -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    $status = docker inspect --format "{{.State.Health.Status}}" waskita-db-1 2>$null
    if ($status -eq "healthy") { $ready = $true; break }
    Start-Sleep -Seconds 2
}
if (-not $ready) { Write-Host "Database belum siap; cek 'docker compose logs db'." -ForegroundColor Yellow }

Write-Host "[3/4] Memeriksa UI React..." -ForegroundColor Cyan
if (-not (Test-Path -LiteralPath ".\frontend\dist\index.html")) {
    if (-not (Test-Path -LiteralPath ".\frontend\node_modules")) {
        Write-Host "      Memasang dependensi frontend (sekali saja)..." -ForegroundColor DarkGray
        Push-Location frontend
        npm install --no-audit --no-fund
        Pop-Location
    }
    Write-Host "      Membangun UI..." -ForegroundColor DarkGray
    Push-Location frontend
    npm run build
    Pop-Location
}

Write-Host "[4/4] Menjalankan API + UI di http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host "      Buka di browser: http://127.0.0.1:8000   (API docs: /docs)" -ForegroundColor Green
Write-Host "      Hentikan dengan Ctrl+C." -ForegroundColor DarkGray

& ".\backend\.venv\Scripts\python.exe" -m uvicorn app.main:app `
    --app-dir backend --host 127.0.0.1 --port 8000
