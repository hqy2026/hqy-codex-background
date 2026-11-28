[CmdletBinding()]
param([string]$OutputDirectory, [string]$NodeExecutable, [switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$workspace = $PSScriptRoot
$source = Join-Path $workspace 'vendor-source\Codex-Dream-Skin-Manager-3.1.1'
$sdk = Join-Path $workspace '.build-tools\dotnet'
if (-not $NodeExecutable) {
  $NodeExecutable = Join-Path $workspace 'outputs\HQY-Codex-Background\runtime\node\node.exe'
  if (-not (Test-Path -LiteralPath $NodeExecutable -PathType Leaf)) {
    $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($null -eq $nodeCommand) { throw 'Node.js is missing. Extract the personal portable package or specify -NodeExecutable with Windows x64 Node.js 22.22.2 or newer in the 22.x series.' }
    $NodeExecutable = $nodeCommand.Source
  }
}
$node = (Resolve-Path -LiteralPath $NodeExecutable -ErrorAction Stop).Path
$runtimeInfo = (& $node -p 'JSON.stringify({version:process.versions.node,platform:process.platform,arch:process.arch})') | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $runtimeInfo.platform -ne 'win32' -or $runtimeInfo.arch -ne 'x64' -or
    $runtimeInfo.version -notmatch '^22\.\d+\.\d+$' -or [version]$runtimeInfo.version -lt [version]'22.22.2') {
  throw 'Build requires Windows x64 Node.js >=22.22.2 <23. Specify a compatible -NodeExecutable.'
}
foreach ($required in @((Join-Path $sdk 'dotnet.exe'), (Join-Path (Split-Path -Parent $node) 'LICENSE'),
    (Join-Path $source 'node_modules\typescript\bin\tsc'), (Join-Path $source 'node_modules\vite\bin\vite.js'))) {
  if (-not (Test-Path -LiteralPath $required -PathType Leaf)) { throw "Build prerequisite is missing: $required" }
}
if ($CheckOnly) {
  [pscustomobject]@{ Node = $node; NodeVersion = $runtimeInfo.version; Dotnet = (Join-Path $sdk 'dotnet.exe'); PrerequisitesPresent = $true }
  return
}
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $source ('build\HQYCodexBackground-' + (Get-Date -Format 'yyyyMMdd-HHmmss')) }
$env:PATH = "$sdk;$(Split-Path $node);$env:PATH"
$env:DOTNET_ROOT = $sdk
$env:DOTNET_CLI_HOME = Join-Path $workspace '.build-tools\dotnet-home'
$env:NUGET_PACKAGES = Join-Path $workspace '.build-tools\nuget'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE = '1'
$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'

# Draw a simple personal monogram as the native executable icon.
Add-Type -AssemblyName System.Drawing
$bitmap = [Drawing.Bitmap]::new(256, 256)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([Drawing.Color]::FromArgb(35, 27, 53))
$brush = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(204, 174, 242))
$graphics.FillRectangle($brush, 63, 60, 26, 136)
$graphics.FillRectangle($brush, 167, 60, 26, 136)
$graphics.FillRectangle($brush, 89, 115, 78, 26)
$icon = [Drawing.Icon]::FromHandle($bitmap.GetHicon())
$stream = [IO.File]::Create((Join-Path $source 'assets\HQYCodexBackground.ico'))
try { $icon.Save($stream) } finally { $stream.Dispose(); $icon.Dispose(); $brush.Dispose(); $graphics.Dispose(); $bitmap.Dispose() }

Push-Location $source
try {
  & $node 'tools\sync-runtime-assets.mjs'
  if ($LASTEXITCODE -ne 0) { throw 'Runtime resource generation failed.' }
  & $node 'node_modules\typescript\bin\tsc' -p 'ui\manager\tsconfig.json'
  if ($LASTEXITCODE -ne 0) { throw 'UI type check failed.' }
  & '.\hosts\windows\assemble-shared.ps1' -OutputDirectory $OutputDirectory -NodeExecutable $node
  if (-not (Test-Path (Join-Path $OutputDirectory 'HQYCodexBackground.exe'))) { throw 'Native executable missing.' }
} finally { Pop-Location }
Copy-Item -LiteralPath (Join-Path $workspace '使用说明.md'), (Join-Path $workspace '启动我的Codex.vbs') -Destination $OutputDirectory
$launcher = Get-Content -LiteralPath (Join-Path $workspace 'launch-personal.ps1') -Raw
[IO.File]::WriteAllText((Join-Path $OutputDirectory 'launch-personal.ps1'), $launcher, [Text.UTF8Encoding]::new($true))
Write-Output "HQY personal build: $OutputDirectory"
