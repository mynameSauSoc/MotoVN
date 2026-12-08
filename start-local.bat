@echo off
title MotoVN Showroom - Local Server (Port 3002)
cd /d "%~dp0"

echo ==================================================
echo   KHOI DONG HE THONG MOTOVN (LOCALHOST:3002)
echo ==================================================

REM Kiem tra XAMPP MySQL cong 3307
netstat -ano | findstr ":3307 " >nul
if errorlevel 1 (
  echo [1/2] Dang bat XAMPP MariaDB (cong 3307)...
  start "" "C:\xampp\mysql_start.bat"
  timeout /t 3 /nobreak >nul
) else (
  echo [1/2] XAMPP MariaDB dang chay san tren cong 3307.
)

echo [2/2] Dang khoi dong Backend + Frontend tai http://localhost:3002 ...
echo       Trang ban hang : http://localhost:3002/
echo       Trang quan tri : http://localhost:3002/admin.html
echo       phpMyAdmin     : http://localhost/phpmyadmin/
echo.
start "" "http://localhost:3002/"
cd /d "%~dp0backend"
node server.js
pause
