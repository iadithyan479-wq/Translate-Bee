@echo off
setlocal

cd /d "%~dp0"

echo Translate Bee - Windows installation
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js is not installed or is not available on PATH.
  echo Install Node.js 24.12.0 or newer from https://nodejs.org/
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo ERROR: npm is not installed or is not available on PATH.
  exit /b 1
)

for /f "tokens=1" %%v in ('node --version') do set NODE_VERSION=%%v
echo Detected Node.js %NODE_VERSION%

if not exist ".env" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env" >nul
    echo Created .env from .env.example
    echo Add your GEMINI_API_KEY to .env before using live translation.
  ) else (
    echo WARNING: .env.example was not found. Create a .env file manually.
  )
) else (
  echo Existing .env found - leaving it unchanged.
)

echo.
echo Installing dependencies...
npm install
if errorlevel 1 (
  echo ERROR: Dependency installation failed.
  exit /b 1
)

echo.
echo Installation complete.
echo Start the development server with: npm run dev
endlocal
