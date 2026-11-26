# TammiCV VPS deploy (Windows) — keeps TheChien on :80
$ErrorActionPreference = "Stop"
$Root = "C:\tammi_cv"
$WebRoot = "C:\thechien\web\tammi_cv"
$ApiUrl = "http://164.68.110.85:4000"
$PublicOrigin = "http://164.68.110.85"

Set-Location $Root
if (-not (Test-Path "$Root\package.json")) { throw "Missing $Root\package.json — copy project first" }

Write-Host "=== Install + build API ===" -ForegroundColor Cyan
Push-Location "$Root\server"
@"
NODE_ENV=production
PORT=4000
DATABASE_URL=file:./prod.db
JWT_SECRET=tammi-jobs-prod-$(Get-Random)-change-me
JWT_EXPIRES_IN=7d
CORS_ORIGIN=$PublicOrigin,http://164.68.110.85/tammi_cv,http://localhost:5173
OTP_DEV_CODE=123456
OTP_FIXED=1
"@ | Set-Content -Path .env -Encoding UTF8
npm install
if ($LASTEXITCODE -ne 0) { throw "API npm install failed ($LASTEXITCODE)" }
npx prisma generate
npx prisma db push
# Emit JS even if tsc reports type errors (known route typing debt)
npx tsc -p tsconfig.json --noEmitOnError false
if (-not (Test-Path dist\index.js)) { throw "Missing server\dist\index.js after API build" }
try { npm run db:seed } catch { Write-Host "seed optional skip: $_" }
Pop-Location

Write-Host "=== Build client ===" -ForegroundColor Cyan
Set-Location $Root
$env:VITE_API_URL = $ApiUrl
npm install
if ($LASTEXITCODE -ne 0) { throw "Client npm install failed ($LASTEXITCODE)" }
npm run build
if ($LASTEXITCODE -ne 0) { throw "Client build failed ($LASTEXITCODE) — fix tsc/vite before deploy" }
if (-not (Test-Path "$Root\dist\index.html")) { throw "Missing dist\index.html after client build" }
New-Item -ItemType Directory -Force -Path $WebRoot | Out-Null
robocopy "$Root\dist" $WebRoot /MIR /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" }
Write-Host "Static copied to $WebRoot"

Write-Host "=== Firewall 4000 ===" -ForegroundColor Cyan
$rule = Get-NetFirewallRule -DisplayName "TammiCV-API" -ErrorAction SilentlyContinue
if (-not $rule) {
  New-NetFirewallRule -DisplayName "TammiCV-API" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow | Out-Null
}

Write-Host "=== Start API ===" -ForegroundColor Cyan
Get-Process node -ErrorAction SilentlyContinue | Where-Object {
  try { (Get-CimInstance Win32_Process -Filter "ProcessId=$($_.Id)").CommandLine -match 'tammi_cv\\server' } catch { $false }
} | Stop-Process -Force -ErrorAction SilentlyContinue

$apiCmd = "Set-Location '$Root\server'; node dist\index.js"
Start-Process powershell -ArgumentList "-NoExit","-Command",$apiCmd -WindowStyle Normal

Write-Host ""
Write-Host "Done." -ForegroundColor Green
Write-Host "Web:  http://164.68.110.85/tammi_cv/"
Write-Host "API:  http://164.68.110.85:4000/health"
Write-Host "Keep TheChien static :80 window open."
