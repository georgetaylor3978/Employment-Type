@echo off
echo =======================================================
echo    Employment Type Dashboard — First-Time GitHub Setup
echo =======================================================
echo.

echo 1. Initialising git repository...
git init
if %errorlevel% neq 0 (
    echo.
    echo X Git init failed. Is Git installed?
    pause
    exit /b %errorlevel%
)
echo.

echo 2. Creating README...
echo # Employment-Type > README.md
echo.

echo 3. Staging all files...
git add .
echo.

echo 4. Making first commit...
git commit -m "Initial commit: Employment Type dashboard"
if %errorlevel% neq 0 (
    echo.
    echo X Commit failed.
    pause
    exit /b %errorlevel%
)
echo.

echo 5. Setting branch to main...
git branch -M main
echo.

echo 6. Connecting to GitHub remote...
git remote add origin https://github.com/georgetaylor3978/Employment-Type.git
echo.

echo 7. Pushing to GitHub...
git push -u origin main
if %errorlevel% neq 0 (
    echo.
    echo X Push failed. Check your internet connection or GitHub credentials.
    pause
    exit /b %errorlevel%
)

echo.
echo ALL DONE! Dashboard pushed to GitHub.
echo Live at: https://georgetaylor3978.github.io/Employment-Type/
echo NOTE: Enable GitHub Pages in repo Settings if not already on.
echo.
pause
