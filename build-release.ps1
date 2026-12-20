$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$manifest = Get-Content (Join-Path $root "manifest.json") -Raw | ConvertFrom-Json
$version = $manifest.version

$distDir = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

$zipPath = Join-Path $distDir "youtube-turbo-v$version.zip"
if (Test-Path $zipPath) {
  Remove-Item $zipPath -Force
}

$includeFiles = @(
  "manifest.json",
  "background.js",
  "page-hook.js",
  "content.js",
  "content.css",
  "popup.html",
  "popup.css",
  "popup.js",
  "rules_telemetry.json",
  "rules_previews.json",
  "rules_fonts.json",
  "rules_storyboards.json",
  "icons",
  "LICENSE",
  "README.md"
)

$pathsToZip = $includeFiles | ForEach-Object { Join-Path $root $_ }
Compress-Archive -Path $pathsToZip -DestinationPath $zipPath -CompressionLevel Optimal

Write-Output "Release package created: $zipPath"
Get-Item $zipPath | Select-Object Name, Length
