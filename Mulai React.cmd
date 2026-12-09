@echo off
setlocal
cd /d "%~dp0"
title Atlas Arcadia - React
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Pasang Node.js yang sesuai README terlebih dahulu.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Buka http://127.0.0.1:5173/ di browser.
echo Biarkan jendela ini terbuka selama tur digunakan.
call npm run dev
if errorlevel 1 pause
