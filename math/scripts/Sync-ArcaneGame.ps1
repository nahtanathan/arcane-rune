# Syncs math/games/arcane_rune into the math-sdk vendor tree (git submodule at math/vendor/math-sdk).
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$src = Join-Path $repoRoot "math\games\arcane_rune"
$dst = Join-Path $repoRoot "math\vendor\math-sdk\games\arcane_rune"
$makefile = Join-Path $repoRoot "math\vendor\math-sdk\Makefile"
if (-not (Test-Path $makefile)) {
  Write-Error "math/vendor/math-sdk is missing. Run: git submodule update --init --recursive math/vendor/math-sdk"
}
if (-not (Test-Path $src)) {
  Write-Error "Source game folder not found: $src"
}
New-Item -ItemType Directory -Path $dst -Force | Out-Null
robocopy $src $dst /E /NFL /NDL /NJH /NJS /IS /IT | Out-Null
$code = $LASTEXITCODE
if ($code -ge 8) {
  Write-Error "robocopy failed with exit code $code"
}
Write-Host "Synced $src -> $dst"
