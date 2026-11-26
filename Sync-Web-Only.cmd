@echo off
echo Syncing client dist to C:\thechien\web\tammi_cv ...
if not exist "C:\thechien\web\tammi_cv" mkdir "C:\thechien\web\tammi_cv"
xcopy /E /Y /I "\\tsclient\D\TonghopDemo\TammiCV\dist\*" "C:\thechien\web\tammi_cv\"
echo Done. Open http://164.68.110.85/tammi_cv/
pause
