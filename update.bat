@echo off
echo =======================================================
echo    Employment Type Dashboard — Push Update to GitHub
echo =======================================================
echo.

echo 1. Checking for changes...
git status -s
echo.

echo 2. Staging all changes...
git add .
echo.

echo 3. Committing changes...
git commit -m "Update: Employment Type dashboard"
if %errorlevel% neq 0 (
    echo.
    echo No changes to commit — everything is already up to date.
    pause
    exit /b 0
)
echo.

echo 4. Pushing to GitHub...
git push
if %errorlevel% neq 0 (
    echo.
    echo X Push failed. Check your internet connection or GitHub credentials.
    pause
    exit /b %errorlevel%
)

echo.
echo ALL DONE! Changes pushed to GitHub.
echo Live at: https://georgetaylor3978.github.io/Employment-Type/
echo NOTE: It may take 1-2 minutes for GitHub Pages to update.
echo.
pause
