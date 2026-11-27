# Sync local SQLite DB -> VPS TammiCV
# Local:  server\prisma\dev.db
# VPS:    C:\tammi_cv\server\prisma\prod.db  (DATABASE_URL=file:./prod.db)
#
# Usage (local PC):
#   .\Sync-Db-ToVPS.ps1
# Then copy the staged file to VPS (RDP drag/drop or \\tsclient), run VPS commands printed below.

$ErrorActionPreference = "Stop"
$LocalDb = Join-Path $PSScriptRoot "server\prisma\dev.db"
$StageDir = Join-Path $env:USERPROFILE "Desktop\TammiCV-DB-Sync"
$StageFile = Join-Path $StageDir "prod.db"
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"

if (-not (Test-Path $LocalDb)) {
  throw "Khong tim thay DB local: $LocalDb"
}

$info = Get-Item $LocalDb
Write-Host "=== Local DB ===" -ForegroundColor Cyan
Write-Host "Path: $($info.FullName)"
Write-Host "Size: $([math]::Round($info.Length/1KB,1)) KB"
Write-Host "Time: $($info.LastWriteTime)"

New-Item -ItemType Directory -Force -Path $StageDir | Out-Null
Copy-Item -Force $LocalDb $StageFile
# Also keep a timestamped copy for safety
Copy-Item -Force $LocalDb (Join-Path $StageDir "dev-$Stamp.db")

Write-Host ""
Write-Host "Da copy sang Desktop:" -ForegroundColor Green
Write-Host "  $StageFile"
Write-Host "  $(Join-Path $StageDir "dev-$Stamp.db")"
Write-Host ""
Write-Host "=== Buoc tiep theo ===" -ForegroundColor Yellow
Write-Host "1) RDP vao 164.68.110.85 (Administrator)"
Write-Host "2) Copy file prod.db vao VPS bang 1 trong cac cach:"
Write-Host "   A. Keo-tha Desktop\TammiCV-DB-Sync\prod.db vao C:\tammi_cv\server\prisma\"
Write-Host "   B. Neu \\tsclient co: copy tu share (lenh VPS ben duoi)"
Write-Host "3) Tren VPS PowerShell, chay block BACKUP + REPLACE + RESTART (in phia duoi)."
Write-Host ""
Write-Host "---------- COPY/PASTE TREN VPS PowerShell ----------" -ForegroundColor Magenta
@"
# === BACKUP DB VPS (bat buoc) ===
`$VpsDbDir = 'C:\tammi_cv\server\prisma'
`$VpsDb    = Join-Path `$VpsDbDir 'prod.db'
`$BakDir   = 'C:\tammi_cv\backups'
New-Item -ItemType Directory -Force -Path `$BakDir | Out-Null
`$Stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
if (Test-Path `$VpsDb) {
  Copy-Item -Force `$VpsDb (Join-Path `$BakDir "prod.db.bak-`$Stamp")
  Write-Host "Backup OK: `$BakDir\prod.db.bak-`$Stamp"
} else {
  Write-Host "Chua co prod.db tren VPS — se tao moi"
}

# === STOP API (node tammi_cv\server) ===
Get-Process node -ErrorAction SilentlyContinue | Where-Object {
  try { (Get-CimInstance Win32_Process -Filter "ProcessId=`$(`$_.Id)").CommandLine -match 'tammi_cv\\server' } catch { `$false }
} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
Write-Host 'API stopped (neu dang chay)'

# === COPY DB (chon 1) ===
# Cach A: da keo-tha prod.db vao prisma\ — chi can xac nhan:
#   Test-Path `$VpsDb
# Cach B: tu \\tsclient (neu co)
`$TsClient = Get-ChildItem '\\tsclient' -ErrorAction SilentlyContinue | Select-Object -First 1
if (`$TsClient) {
  `$Src = Get-ChildItem '\\tsclient\*\Desktop\TammiCV-DB-Sync\prod.db' -ErrorAction SilentlyContinue |
    Select-Object -First 1
  if (-not `$Src) {
    `$Src = Get-ChildItem '\\tsclient\*\Users\*\Desktop\TammiCV-DB-Sync\prod.db' -ErrorAction SilentlyContinue |
      Select-Object -First 1
  }
  if (`$Src) {
    Copy-Item -Force `$Src.FullName `$VpsDb
    Write-Host "Copied from tsclient: `$(`$Src.FullName)"
  } else {
    Write-Host "Khong thay TammiCV-DB-Sync\prod.db tren \\tsclient — hay keo-tha thu cong vao `$VpsDb"
  }
} else {
  Write-Host "\\tsclient khong co — hay keo-tha Desktop\TammiCV-DB-Sync\prod.db -> `$VpsDb"
}

if (-not (Test-Path `$VpsDb)) { throw "Thieu `$VpsDb — copy file truoc khi tiep tuc" }
Get-Item `$VpsDb | Format-List FullName, Length, LastWriteTime

# === Dam bao .env dung prod.db ===
`$EnvFile = 'C:\tammi_cv\server\.env'
if (-not (Test-Path `$EnvFile)) { throw "Thieu `$EnvFile" }
`$envText = Get-Content `$EnvFile -Raw
if (`$envText -notmatch 'DATABASE_URL\s*=\s*file:\./prod\.db') {
  if (`$envText -match 'DATABASE_URL\s*=') {
    `$envText = `$envText -replace 'DATABASE_URL\s*=.*', 'DATABASE_URL=file:./prod.db'
  } else {
    `$envText = `$envText.TrimEnd() + "`nDATABASE_URL=file:./prod.db`n"
  }
  Set-Content -Path `$EnvFile -Value `$envText -Encoding UTF8
  Write-Host 'Updated DATABASE_URL=file:./prod.db'
} else {
  Write-Host 'DATABASE_URL da dung file:./prod.db'
}

# === Prisma + restart API ===
Set-Location 'C:\tammi_cv\server'
npx prisma generate
npx prisma db push
Start-Process powershell -ArgumentList '-NoExit','-Command',"Set-Location 'C:\tammi_cv\server'; node dist\index.js" -WindowStyle Normal
Write-Host 'API started. Health: http://164.68.110.85:4000/health'
"@
Write-Host "---------- HET BLOCK VPS ----------" -ForegroundColor Magenta
Write-Host ""
Write-Host "Sau khi xong, mo http://164.68.110.85:4000/health de kiem tra."
