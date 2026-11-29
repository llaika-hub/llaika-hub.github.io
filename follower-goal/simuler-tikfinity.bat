@echo off
chcp 65001 >nul
title Simulateur TikFinity (test sans live)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0simuler-tikfinity.ps1"
pause
