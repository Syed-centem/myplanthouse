@echo off
title MyPlantHouse Botanical E-Commerce Launcher
echo ========================================================
echo   Launching MyPlantHouse Full-Stack Botanical Storefront
echo ========================================================
echo.
echo [1/2] Starting Spring Boot API on http://localhost:8080 ...
start "MyPlantHouse Backend (Spring Boot)" cmd /k "cd /d "%~dp0backend" && set MAVEN_OPTS=-Djavax.net.ssl.trustStoreType=Windows-ROOT && mvn spring-boot:run"

echo [2/2] Starting React + Vite Frontend on http://localhost:5173 ...
start "MyPlantHouse Frontend (Vite)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Both servers are launching in separate terminal windows.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:8080/api/products
echo.
pause
