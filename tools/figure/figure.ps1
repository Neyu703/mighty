# Builds, checks and draws the exercise figures. The first run sets up the work folder.
# usage: powershell -ExecutionPolicy Bypass -File tools\figure\figure.ps1 [-Work E:\Projects\mighty-figure]
param([string]$Work = 'E:\Projects\mighty-figure')

$ErrorActionPreference = 'Stop'
$Here = $PSScriptRoot
$Repo = (Resolve-Path (Join-Path $Here '..\..')).Path
$env:FIGURE_WORK = $Work
$env:PYTHONUTF8 = '1'
$Python = Join-Path $Work 'venv\Scripts\python.exe'

function Invoke-Step([string]$Exe, [string[]]$Arguments) {
  & $Exe @Arguments
  if ($LASTEXITCODE -ne 0) { throw "$Exe $Arguments failed with $LASTEXITCODE" }
}

New-Item -ItemType Directory -Force (Join-Path $Work 'js'), (Join-Path $Work 'v3') | Out-Null
if (-not (Test-Path (Join-Path $Work 'mpfb2'))) {
  Invoke-Step git @('clone', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/makehumancommunity/mpfb2', (Join-Path $Work 'mpfb2'))
  Invoke-Step git @('-C', (Join-Path $Work 'mpfb2'), 'sparse-checkout', 'set', 'src/mpfb/data/3dobjs', 'src/mpfb/data/rigs/standard', 'src/mpfb/data/targets/macrodetails')
}
if (-not (Test-Path $Python)) {
  Invoke-Step uv @('venv', (Join-Path $Work 'venv'))
  Invoke-Step uv @('pip', 'install', '--python', $Python, 'numpy==2.5.5', 'scipy==1.18.1', 'pillow==13.0.0')
}
if (-not (Test-Path (Join-Path $Work 'js\node_modules\playwright'))) {
  Set-Content -Encoding ascii (Join-Path $Work 'js\package.json') '{ "private": true }'
  Invoke-Step pnpm @('--dir', (Join-Path $Work 'js'), 'add', '--save-exact', 'three@0.186.1', '@gltf-transform/core@4.5.1', '@gltf-transform/extensions@4.5.1', '@gltf-transform/functions@4.5.1', 'meshoptimizer@1.3.0', 'playwright@1.63.0')
}

foreach ($pair in @(@('male', 'atlas.json'), @('female', 'atlas_f.json'))) {
  Invoke-Step node @("$Here\dump.mjs", "$Repo\src\assets\full-body-$($pair[0])-mobile.glb", (Join-Path $Work $pair[1]))
}
$env:LOOK = 'B'
foreach ($sex in 'M', 'F') {
  $env:SEX = $sex
  Invoke-Step $Python @("$Here\build4.py")
  Invoke-Step node @("$Here\check.cjs", 'render5.html', $sex, "posed_$sex.json")
  Invoke-Step $Python @("$Here\check.py", $sex, "posed_$sex.json")
  Invoke-Step $Python @("$Here\frames.py", $sex)
  Invoke-Step node @("$Here\shot5.cjs", "frames_$sex.json", $sex)
}
Invoke-Step $Python @("$Here\out5.py")
Invoke-Step node @("$Here\export.mjs")
Write-Host "Done: $Work\v3\bewegungen.gif"
