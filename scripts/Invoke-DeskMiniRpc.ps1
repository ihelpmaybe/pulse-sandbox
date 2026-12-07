<#
.SYNOPSIS
Manage an existing PulseChain mainnet Compose installation used by the desk.
.EXAMPLE
.\scripts\Invoke-DeskMiniRpc.ps1 start -ComposeFile C:\pulse\compose.yaml -DataPath D:\pulse-data
.EXAMPLE
.\scripts\Invoke-DeskMiniRpc.ps1 health -DataPath D:\pulse-data
.EXAMPLE
.\scripts\Invoke-DeskMiniRpc.ps1 stop -ComposeFile C:\pulse\compose.yaml
.PARAMETER DataPath
An existing path on the local volume holding node data (or the Docker disk image).
.PARAMETER WarnBelowGiB
Free-space warning threshold. This reserve does not estimate initial sync size.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory, Position=0)]
  [ValidateSet('start', 'stop', 'health')]
  [string]$Action,
  [string]$ComposeFile,
  [string]$DataPath,
  [ValidateRange(1, 2147483647)]
  [int]$WarnBelowGiB = 50
)

$ErrorActionPreference = 'Stop'
if ($Action -ne 'stop') {
  if (!$DataPath) { throw 'Specify -DataPath on the volume that stores node data.' }
  $item = Get-Item -LiteralPath $DataPath
  if ($item.PSProvider.Name -ne 'FileSystem') { throw 'DataPath must be a filesystem path.' }
  $volume = [System.IO.DriveInfo]::new([System.IO.Path]::GetPathRoot($item.FullName))
  $freeGiB = $volume.AvailableFreeSpace / 1GB
  Write-Output ('Node data volume {0} has {1:N1} GiB free.' -f $volume.Name, $freeGiB)
  if ($freeGiB -lt $WarnBelowGiB) {
    Write-Warning "Node data volume is below the $WarnBelowGiB GiB free-space threshold."
  }
}

if ($Action -eq 'health') {
  & "$PSScriptRoot/Test-DeskLocalRpc.ps1"
  return
}

if (!$ComposeFile -or !(Test-Path -LiteralPath $ComposeFile -PathType Leaf)) {
  throw 'Specify -ComposeFile pointing to the local PulseChain Compose file.'
}
$config = (Get-Item -LiteralPath $ComposeFile).FullName
if ($Action -eq 'start') {
  & docker compose -f $config up -d
} else {
  & docker compose -f $config stop
}
if ($LASTEXITCODE -ne 0) { throw "Docker Compose $Action failed (exit $LASTEXITCODE)." }
