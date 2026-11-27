# One-shot: create serve-web80.js, free :80 if needed, start node, verify localhost
$ErrorActionPreference = 'Continue'
$webRoot = 'C:\thechien\web'
$tammi = Join-Path $webRoot 'tammi_cv'
$dir = 'C:\tammi_cv'
$js = Join-Path $dir 'serve-web80.js'
$log = Join-Path $dir 'serve80.log'
New-Item -ItemType Directory -Force -Path $dir | Out-Null

if (Test-Path (Join-Path $tammi 'index.html')) {
  New-Item -ItemType Directory -Force -Path (Join-Path $tammi 'cms') | Out-Null
  Copy-Item (Join-Path $tammi 'index.html') (Join-Path $tammi 'cms\index.html') -Force
  Write-Host "SPA_OK $tammi\cms\index.html" -ForegroundColor Green
} else {
  Write-Host "SPA_MISSING $tammi\index.html" -ForegroundColor Red
}

$jsBody = @'
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = process.env.WEB_ROOT || 'C:\\thechien\\web';
const PORT = Number(process.env.WEB_PORT || 80);
const HOST = process.env.WEB_HOST || '0.0.0.0';
const MIME = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.map':'application/json'};
const spa = path.join(ROOT, 'tammi_cv', 'index.html');
function safe(root, u) {
  const c = decodeURIComponent(u.split('?')[0]).replace(/^\/+/, '');
  const full = path.normalize(path.join(root, c));
  const nroot = path.normalize(root + path.sep);
  if (!full.startsWith(nroot) && full !== path.normalize(root)) return null;
  return full;
}
const server = http.createServer((req, res) => {
  try {
    let u = decodeURIComponent((req.url || '/').split('?')[0]);
    if (u.endsWith('/')) u += 'index.html';
    let file = safe(ROOT, u);
    if (!file) { res.writeHead(403); return res.end('Forbidden'); }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      if (u.toLowerCase().startsWith('/tammi_cv') && fs.existsSync(spa)) {
        res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
        return fs.createReadStream(spa).pipe(res);
      }
      res.writeHead(404); return res.end('Not Found');
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {'Content-Type': MIME[ext] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e && e.message ? e.message : e)); }
});
server.on('error', (err) => { console.error('LISTEN_FAIL', err.code || '', err.message || err); process.exit(1); });
server.listen(PORT, HOST, () => console.log('OK listening http://' + HOST + ':' + PORT + ' root=' + ROOT));
'@
[System.IO.File]::WriteAllText($js, $jsBody, [System.Text.UTF8Encoding]::new($false))
Write-Host "WROTE $js (no BOM)" -ForegroundColor Green

# Kill listeners on :80 (keep API :4000)
Get-NetTCPConnection -LocalPort 80 -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
  try {
    $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue
    if ($p -and $p.ProcessName -match 'node|http|w3wp|iis') {
      Write-Host "KILL pid=$($p.Id) $($p.ProcessName) on :80" -ForegroundColor Yellow
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
  } catch {}
}
Get-Process node -ErrorAction SilentlyContinue | Where-Object {
  try { (Get-CimInstance Win32_Process -Filter "ProcessId=$($_.Id)").CommandLine -match 'serve-web80' } catch { $false }
} | ForEach-Object { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }

# Clear http.sys / WinNAT collisions that often steal :80
try { net stop http /y 2>$null | Out-Null } catch {}
Start-Sleep -Seconds 1
try { net start http 2>$null | Out-Null } catch {}
try { Restart-Service hns -Force -ErrorAction SilentlyContinue } catch {}

Remove-Item $log -Force -ErrorAction SilentlyContinue
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }
if (-not (Test-Path $node)) { Write-Host 'FAIL node.exe not found' -ForegroundColor Red; return }

$env:WEB_ROOT = $webRoot
$env:WEB_PORT = '80'
$env:WEB_HOST = '0.0.0.0'
$p = Start-Process -FilePath $node -ArgumentList @($js) -WorkingDirectory $dir -WindowStyle Minimized -RedirectStandardOutput $log -RedirectStandardError $log -PassThru
Write-Host "STARTED node pid=$($p.Id) log=$log" -ForegroundColor Cyan
Start-Sleep -Seconds 3

$listenPort = 80
if ($p.HasExited) {
  Write-Host 'FAIL node exited early on :80:' -ForegroundColor Red
  if (Test-Path $log) { Get-Content $log }
  Write-Host '--- excluded port ranges (Hyper-V often blocks 80) ---' -ForegroundColor Yellow
  netsh interface ipv4 show excludedportrange protocol=tcp
  Write-Host 'RETRY on :8080 ...' -ForegroundColor Yellow
  $listenPort = 8080
  $env:WEB_PORT = '8080'
  Remove-Item $log -Force -ErrorAction SilentlyContinue
  $p = Start-Process -FilePath $node -ArgumentList @($js) -WorkingDirectory $dir -WindowStyle Minimized -RedirectStandardOutput $log -RedirectStandardError $log -PassThru
  Start-Sleep -Seconds 3
  if ($p.HasExited) {
    Write-Host 'FAIL node also exited on :8080:' -ForegroundColor Red
    if (Test-Path $log) { Get-Content $log }
  } else {
    Write-Host "NODE_ALIVE pid=$($p.Id) port=8080" -ForegroundColor Green
    if (Test-Path $log) { Get-Content $log }
  }
} else {
  Write-Host "NODE_ALIVE pid=$($p.Id) port=80" -ForegroundColor Green
  if (Test-Path $log) { Get-Content $log }
}

$ok = $false
$base = "http://127.0.0.1$(if ($listenPort -ne 80) { ':' + $listenPort } else { '' })"
foreach ($url in @(
  "$base/",
  "$base/tammi_cv/",
  "$base/tammi_cv/cms",
  "$base/tammi_cv/cms/"
)) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
    Write-Host "OK $url -> $($r.StatusCode) len=$($r.RawContentLength)" -ForegroundColor Green
    if ($url -match 'tammi_cv') { $ok = $true }
  } catch {
    Write-Host "FAIL $url -> $($_.Exception.Message)" -ForegroundColor Red
  }
}

Get-NetTCPConnection -LocalPort $listenPort -State Listen -ErrorAction SilentlyContinue |
  Format-Table LocalAddress, LocalPort, State, OwningProcess -Auto

if ($ok) {
  Write-Host "SUCCESS web :$listenPort is up" -ForegroundColor Green
  if ($listenPort -eq 80) {
    Write-Host 'Public: http://164.68.110.85/tammi_cv/  |  http://164.68.110.85/tammi_cv/cms'
  } else {
    Write-Host 'Public: http://164.68.110.85:8080/tammi_cv/  |  http://164.68.110.85:8080/tammi_cv/cms'
    Write-Host 'Mo firewall inbound TCP 8080 neu can.'
  }
  Write-Host 'CMS login: +84900000000 / Admin@123'
} else {
  Write-Host "FAIL :$listenPort still down — see $log / excludedportrange" -ForegroundColor Red
  Write-Host 'BACKUP: chay serve-spa-on-api-port.js tren :8080 (khong dung :4000 de tranh de API).'
}
