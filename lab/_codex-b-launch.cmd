@echo off
REM Launch from repo: lab\_codex-b-launch.cmd (no machine-specific paths)
set "ROOT=%~dp0.."
cd /d "%ROOT%"
where codex >nul 2>&1
if errorlevel 1 (
  echo codex CLI not on PATH. Install Codex or set CODEX_EXE.
  exit /b 1
)
if defined CODEX_EXE (
  set "EXE=%CODEX_EXE%"
) else (
  set "EXE=codex"
)
"%EXE%" exec -C "%ROOT%" --approve-for-me --skip-git-repo-check --json -o "%~dp0_codex-b-last-message.txt" - < "%~dp0_codex-prompt.txt" > "%~dp0codex-exec-b.jsonl" 2> "%~dp0_codex-b.err.log"
