<#
  Starts the kiosk: the local web server, then Microsoft Edge full screen.

    powershell -ExecutionPolicy Bypass -File kiosk\start-kiosk.ps1

  Edge runs with its own profile folder (kiosk\profile) so nothing from a
  personal profile appears, and with flags that keep first-run prompts,
  translation bars and swipe-to-go-back away. If Edge or the server exits, both
  are started again, so the screen recovers by itself.

  To leave kiosk mode: Alt+F4, then close this window (or end the task).
#>
param(
  [int]$Port = 4321,
  [string]$Dist = (Join-Path $PSScriptRoot '..\dist')
)

$ErrorActionPreference = 'Stop'
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw 'Node.js was not found on PATH. Install Node 20 or later.' }

$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge was not found.' }

$url = "http://127.0.0.1:$Port/"
$profileDir = Join-Path $PSScriptRoot 'profile'
$serverScript = Join-Path $PSScriptRoot 'serve.mjs'

$edgeArgs = @(
  '--kiosk', $url,
  '--edge-kiosk-type=fullscreen',
  "--user-data-dir=`"$profileDir`"",
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-features=Translate,msEdgeSidebarV2,OverscrollHistoryNavigation',
  '--disable-pinch',
  '--overscroll-history-navigation=0',
  '--autoplay-policy=no-user-gesture-required',
  '--disable-session-crashed-bubble',
  '--noerrdialogs'
)

function Test-KioskServer {
  try { (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch { $false }
}

while ($true) {
  if (-not (Test-KioskServer)) {
    Write-Host "Starting server on $url"
    Start-Process -FilePath $node -ArgumentList "`"$serverScript`"", $Port, "`"$Dist`"" -WindowStyle Hidden | Out-Null
    $deadline = (Get-Date).AddSeconds(15)
    while (-not (Test-KioskServer)) {
      if ((Get-Date) -gt $deadline) { throw "The server did not start. Is dist\ built, and is port $Port free?" }
      Start-Sleep -Milliseconds 300
    }
  }

  Write-Host 'Starting Edge in kiosk mode'
  $browser = Start-Process -FilePath $edge -ArgumentList $edgeArgs -PassThru
  $browser.WaitForExit()

  # Edge may hand off to a process already running with this profile; wait for
  # that one too before restarting.
  while (Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$profileDir*" }) {
    Start-Sleep -Seconds 2
  }
  Write-Host 'Edge closed; restarting in 3 seconds (close this window to stop).'
  Start-Sleep -Seconds 3
}
