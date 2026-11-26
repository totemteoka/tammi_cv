@echo off
echo === Sync fixed Deploy script + server src from tsclient ===
copy /Y "\\tsclient\D\TonghopDemo\TammiCV\Deploy-TammiCV.ps1" "C:\tammi_cv\Deploy-TammiCV.ps1"
xcopy /E /Y /I "\\tsclient\D\TonghopDemo\TammiCV\server\src" "C:\tammi_cv\server\src"
cd /d C:\tammi_cv
powershell -ExecutionPolicy Bypass -File .\Deploy-TammiCV.ps1
echo.
pause
