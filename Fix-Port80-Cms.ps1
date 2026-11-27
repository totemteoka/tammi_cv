# Restart static host on :80 and ensure SPA fallback for /tammi_cv/cms
$ErrorActionPreference = "Continue"
Write-Host "=== Check :80 + CMS SPA fallback ===" -ForegroundColor Cyan

$web = "C:\thechien\web"
$tammi = Join-Path $web "tammi_cv"
$srcRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $srcRoot -or $srcRoot -eq "") { $srcRoot = "\\tsclient\D\TonghopDemo\TammiCV" }

Write-Host "`n--- Kill old serve-web80 / free :80 ---"
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'serve-web80' } |
  ForEach-Object {
    Write-Host "Stopping serve-web80 PID $($_.ProcessId)"
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }

# Do NOT kill Tammi API on :4000
$owners80 = Get-NetTCPConnection -LocalPort 80 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique
foreach ($opid in $owners80) {
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$opid" -ErrorAction SilentlyContinue).CommandLine
  if ($cmd -and ($cmd -match 'serve-web80' -or $cmd -match 'thechien\\web' -or $cmd -match 'npx.*serve')) {
    Write-Host "Stopping :80 owner PID $opid ($cmd)"
    Stop-Process -Id $opid -Force -ErrorAction SilentlyContinue
  } else {
    Write-Host "Port 80 owned by PID $opid cmd=$cmd"
  }
}
Start-Sleep -Seconds 1

Write-Host "`n--- Ensure web files ---"
if (Test-Path (Join-Path $tammi "index.html")) {
  New-Item -ItemType Directory -Force -Path (Join-Path $tammi "cms") | Out-Null
  Copy-Item (Join-Path $tammi "index.html") (Join-Path $tammi "cms\index.html") -Force
  Write-Host "SPA fallback: $tammi\cms\index.html OK" -ForegroundColor Green
} else {
  Write-Host "MISSING $tammi\index.html" -ForegroundColor Red
  $distCandidates = @(
    (Join-Path $srcRoot "dist"),
    "C:\tammi_cv\dist",
    "C:\tammi_cv\client\dist"
  )
  foreach ($d in $distCandidates) {
    if (Test-Path (Join-Path $d "index.html")) {
      New-Item -ItemType Directory -Force -Path $tammi | Out-Null
      Copy-Item "$d\*" $tammi -Recurse -Force
      New-Item -ItemType Directory -Force -Path (Join-Path $tammi "cms") | Out-Null
      Copy-Item (Join-Path $tammi "index.html") (Join-Path $tammi "cms\index.html") -Force
      Write-Host "Restored web from $d" -ForegroundColor Green
      break
    }
  }
}

$serveSrc = Join-Path $srcRoot "serve-web80.js"
$serveDst = "C:\tammi_cv\serve-web80.js"
if (Test-Path $serveSrc) {
  New-Item -ItemType Directory -Force -Path "C:\tammi_cv" | Out-Null
  Copy-Item $serveSrc $serveDst -Force
  Write-Host "Copied serve-web80.js" -ForegroundColor Green
} elseif (-not (Test-Path $serveDst)) {
  Write-Host "MISSING serve-web80.js" -ForegroundColor Red
}

Write-Host "`n--- Firewall :80 ---"
try {
  if (-not (Get-NetFirewallRule -DisplayName "TammiCV Web 80" -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName "TammiCV Web 80" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow -Profile Any | Out-Null
    Write-Host "Firewall rule TammiCV Web 80 created" -ForegroundColor Green
  } else {
    Write-Host "Firewall rule TammiCV Web 80 already exists"
  }
} catch {
  Write-Host "Firewall rule skip: $($_.Exception.Message)" -ForegroundColor Yellow
  netsh advfirewall firewall add rule name="TammiCV Web 80" dir=in action=allow protocol=TCP localport=80 | Out-Null
}

Write-Host "`n--- Start static :80 ---"
$log = "C:\tammi_cv\serve-web80.log"
$errLog = "C:\tammi_cv\serve-web80.err.log"
Remove-Item $log,$errLog -Force -ErrorAction SilentlyContinue
$env:WEB_ROOT = $web
$env:WEB_PORT = "80"

# Prefer visible cmd so listen errors are obvious; also log via Start-Process redirect attempt
$proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c","set WEB_ROOT=$web&& set WEB_PORT=80&& node `"$serveDst`" > `"$log`" 2> `"$errLog`"" `
  -WorkingDirectory "C:\tammi_cv" -WindowStyle Minimized -PassThru
Write-Host "Started cmd wrapper PID=$($proc.Id)"
Start-Sleep -Seconds 3
Write-Host "netstat :"
netstat -ano | findstr ":80 "

Write-Host "`n--- Diagnostics ---"
if (Test-Path $log) { Write-Host "stdout:"; Get-Content $log -ErrorAction SilentlyContinue }
if (Test-Path "C:\tammi_cv\serve-web80.err.log") {
  Write-Host "stderr:" -ForegroundColor Yellow
  Get-Content "C:\tammi_cv\serve-web80.err.log" -ErrorAction SilentlyContinue
}
Get-NetTCPConnection -LocalPort 80 -ErrorAction SilentlyContinue |
  Format-Table LocalAddress,LocalPort,State,OwningProcess -Auto
Get-Process -Id $proc.Id -ErrorAction SilentlyContinue | Format-Table Id,ProcessName -Auto

Write-Host "`n--- Local verify ---"
foreach ($url in @("http://127.0.0.1/","http://127.0.0.1/tammi_cv/","http://127.0.0.1/tammi_cv/cms","http://127.0.0.1/tammi_cv/cms/")) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
    Write-Host "$url -> $($r.StatusCode) len=$($r.RawContentLength)" -ForegroundColor Green
  } catch {
    Write-Host "$url -> FAIL $($_.Exception.Message)" -ForegroundColor Red
  }
}

# If :80 still dead, try starting WITHOUT redirect (visible window) for error visibility
$stillDown = -not (Get-NetTCPConnection -LocalPort 80 -State Listen -ErrorAction SilentlyContinue)
if ($stillDown) {
  Write-Host "`n:80 still down - launching visible node window..." -ForegroundColor Yellow
  Start-Process -FilePath "cmd.exe" -ArgumentList "/k","set WEB_ROOT=$web&& set WEB_PORT=80&& node `"$serveDst`"" -WorkingDirectory "C:\tammi_cv"
  Start-Sleep -Seconds 3
  foreach ($url in @("http://127.0.0.1/tammi_cv/","http://127.0.0.1/tammi_cv/cms")) {
    try {
      $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
      Write-Host "$url -> $($r.StatusCode)" -ForegroundColor Green
    } catch {
      Write-Host "$url -> FAIL $($_.Exception.Message)" -ForegroundColor Red
    }
  }
}

Write-Host "`nDone. Public: http://164.68.110.85/tammi_cv/cms" -ForegroundColor Cyan
Write-Host "CMS login: +84900000000 / Admin@123"
