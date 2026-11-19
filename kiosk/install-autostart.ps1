<#
  Registers a scheduled task that starts the kiosk when this user signs in.

    powershell -ExecutionPolicy Bypass -File kiosk\install-autostart.ps1
    powershell -ExecutionPolicy Bypass -File kiosk\install-autostart.ps1 -Remove

  Run it as the user account the kiosk signs in with. It changes nothing else:
  automatic sign-in, sleep, updates and notifications are set up by hand, as
  described in kiosk\README.md.
#>
param([switch]$Remove)

$name = 'In the Path of Love kiosk'
if ($Remove) {
  Unregister-ScheduledTask -TaskName $name -Confirm:$false
  Write-Host "Removed the task '$name'."
  return
}

$script = Join-Path $PSScriptRoot 'start-kiosk.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-ExecutionPolicy Bypass -WindowStyle Minimized -File `"$script`""
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Host "Registered '$name'. It starts at the next sign-in of $env:USERNAME."
