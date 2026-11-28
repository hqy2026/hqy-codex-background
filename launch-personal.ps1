[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
try {
  $start = Join-Path $PSScriptRoot 'windows\scripts\start-dream-skin.ps1'
  if (-not (Test-Path -LiteralPath $start -PathType Leaf)) { throw '软件目录不完整，请完整解压便携包。' }
  # Reuse an existing verified connection. The upstream prompt protects active work
  # if this Codex session needs restarting; never force a restart from the launcher.
  & $start -PromptRestart
} catch {
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show("启动背景未完成：`n$($_.Exception.Message)", 'HQY Codex 背景管理器') | Out-Null
  exit 1
}
