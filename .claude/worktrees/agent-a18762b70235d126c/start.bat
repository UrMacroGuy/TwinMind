@echo off
title TwinMind
color 0F
echo.
echo  ████████╗██╗    ██╗██╗███╗   ██╗███╗   ███╗██╗███╗   ██╗██████╗
echo  ╚══██╔══╝██║    ██║██║████╗  ██║████╗ ████║██║████╗  ██║██╔══██╗
echo     ██║   ██║ █╗ ██║██║██╔██╗ ██║██╔████╔██║██║██╔██╗ ██║██║  ██║
echo     ██║   ██║███╗██║██║██║╚██╗██║██║╚██╔╝██║██║██║╚██╗██║██║  ██║
echo     ██║   ╚███╔███╔╝██║██║ ╚████║██║ ╚═╝ ██║██║██║ ╚████║██████╔╝
echo     ╚═╝    ╚══╝╚══╝ ╚═╝╚═╝  ╚═══╝╚═╝     ╚═╝╚═╝╚═╝  ╚═══╝╚═════╝
echo.
echo  Starting your digital twin...
echo  ─────────────────────────────────────────────────────────────────
echo.
cd /d "%~dp0"
npm start
if %errorlevel% neq 0 (
  echo.
  echo  [ERROR] Something went wrong. Make sure you ran: npm install
  pause
)
