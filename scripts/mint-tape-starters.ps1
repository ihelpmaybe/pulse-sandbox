# Legacy alias — PulseChain.com clone starters mint into lab/starters/clone/ now.
# (Pulse Tape = markets board; not this script's product name.)
param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
  [int]$MaxNew = 0
)
& (Join-Path $PSScriptRoot "mint-clone-starters.ps1") -RepoRoot $RepoRoot -MaxNew $MaxNew
