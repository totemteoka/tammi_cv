# Copy built auth route + restart API (OTP always 123456 until OTP_RANDOM=1)
$ErrorActionPreference = 'Stop'
Write-Host '=== Fix OTP (123456) + restart API ===' -ForegroundColor Cyan

$candidates = @(
  '\\tsclient\D\TonghopDemo\TammiCV\server',
  'D:\TonghopDemo\TammiCV\server',
  '\\tsclient\D\TonghopDemo\TammiCV\server'
)
$src = $candidates | Where-Object { Test-Path (Join-Path $_ 'dist\modules\auth\auth.routes.js') } | Select-Object -First 1
if (-not $src) {
  Write-Host 'Khong thay server\dist tren o D (tsclient).' -ForegroundColor Red
  Write-Host 'RDP Options > Local Resources > More > tick D: > OK > reconnect.' -ForegroundColor Yellow
  exit 1
}
Write-Host "SRC = $src"

$dst = 'C:\tammi_cv\server'
$from = Join-Path $src 'dist\modules\auth\auth.routes.js'
$toDir = Join-Path $dst 'dist\modules\auth'
New-Item -ItemType Directory -Force -Path $toDir | Out-Null
Copy-Item $from (Join-Path $toDir 'auth.routes.js') -Force
Write-Host "Copied auth.routes.js" -ForegroundColor Green

# stop old API
Get-Process node -ErrorAction SilentlyContinue | ForEach-Object {
  try {
    $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($_.Id)").CommandLine
    if ($cmd -and ($cmd -match 'tammi_cv\\server' -or $cmd -match 'tammi_cv/server')) {
      Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
      Write-Host "Stopped PID $($_.Id)"
    }
  } catch {}
}
Start-Sleep -Seconds 1

Start-Process powershell -ArgumentList '-NoExit','-Command',"Set-Location '$dst'; node dist\index.js"
Write-Host ''
Write-Host 'API restarted. Check cua so moi co dong: [otp] ... code=123456' -ForegroundColor Green
Write-Host 'Web: Gui lai OTP roi nhap 123456'
