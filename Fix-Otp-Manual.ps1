Copy-Item "\\tsclient\D\TonghopDemo\TammiCV\server\dist\modules\auth\auth.routes.js" "C:\tammi_cv\server\dist\modules\auth\auth.routes.js" -Force
Get-Process node -ErrorAction SilentlyContinue | ForEach-Object { try { if ((Get-CimInstance Win32_Process -Filter "ProcessId=$($_.Id)").CommandLine -match "tammi_cv") { Stop-Process $_.Id -Force } } catch {} }
Start-Process powershell -ArgumentList "-NoExit","-Command","cd C:\tammi_cv\server; node dist\index.js"
