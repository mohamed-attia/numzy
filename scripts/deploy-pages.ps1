# Build Numzy and publish the dist folder to GitHub Pages.
$ErrorActionPreference = "Stop"
Set-Location (Resolve-Path (Join-Path $PSScriptRoot ".."))

npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npx --no-install gh-pages -d dist --dotfiles
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Published to https://mohamed-attia.github.io/numzy/"
