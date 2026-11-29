param(
  [string]$RepoName = "arunima-act-render",
  [ValidateSet("public", "private")]
  [string]$Visibility = "public"
)

$ErrorActionPreference = "Stop"
Remove-Item Env:GITHUB_TOKEN -ErrorAction SilentlyContinue
Remove-Item Env:GH_TOKEN -ErrorAction SilentlyContinue

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $RootDir

Write-Host "[1/5] Checking GitHub CLI authentication..."
gh auth status | Out-Host
if ($LASTEXITCODE -ne 0) {
  Write-Host "Please log in first: gh auth login" -ForegroundColor Yellow
  exit 1
}

if (-not (Test-Path ".git")) {
  Write-Host "[2/5] Initializing git repository..."
  git init -b main
}

Write-Host "[2/5] Staging project files (excluding >100MB WAV)..."
git add .gitignore .github timeline scripts assets video-studio
git commit -m "Arunima Sinha Remotion studio + 20x parallel GitHub Actions workflow" 2>$null

$remoteExists = git remote 2>$null | Select-String -Pattern "^origin$"
if (-not $remoteExists) {
  Write-Host "[3/5] Creating GitHub repo '$RepoName' ($Visibility) and pushing..."
  gh repo create $RepoName "--$Visibility" --source=. --remote=origin --push
} else {
  Write-Host "[3/5] Pushing to origin main..."
  git push -u origin main
}

Write-Host "[4/5] Uploading 'Class 6 normalised .WAV' to GitHub Release 'assets-v1'..."
$relCheck = gh release view assets-v1 2>$null
if ($LASTEXITCODE -ne 0) {
  gh release create assets-v1 "Class 6 normalised .WAV" --title "Master Audio Asset" --notes "Normalised 602.79s WAV for cloud mux"
} else {
  gh release upload assets-v1 "Class 6 normalised .WAV" --clobber
}

Write-Host "[5/5] Triggering 20x parallel matrix render workflow..."
gh workflow run render-video.yml -f release_tag=assets-v1
Start-Sleep -Seconds 4
$runId = (gh run list --workflow=render-video.yml --limit 1 --json databaseId --jq ".[0].databaseId")
Write-Host "Workflow run ID: $runId — watching progress..."
gh run watch $runId --exit-status

New-Item -ItemType Directory -Force -Path "output" | Out-Null
gh run download $runId -n Class6_Arunima_Act_1080p -D output
Write-Host "DONE! Downloaded output\Class6_Arunima_Act_1080p.mp4" -ForegroundColor Green
