@echo off
chcp 65001 >nul
title Widget objectif d'abonnes - serveur local
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serveur-local.ps1"
pause
