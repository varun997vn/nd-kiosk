# Running the kiosk

The kiosk is a folder of static files (`dist/`) shown by Microsoft Edge in kiosk mode from a web server that listens only on this machine. It needs no network.

## Set up a kiosk PC

1. Install Node.js 20 or later. Edge is part of Windows.
2. Copy this repository's `kiosk/` folder and a built `dist/` folder to the PC, side by side (for example `C:\kiosk\kiosk` and `C:\kiosk\dist`). Build `dist/` on a development machine with `npm run build`.
3. Try it: `powershell -ExecutionPolicy Bypass -File kiosk\start-kiosk.ps1`. Leave with Alt+F4, then close the PowerShell window.
4. Start it at sign-in: `powershell -ExecutionPolicy Bypass -File kiosk\install-autostart.ps1` (undo with `-Remove`).

## Windows settings to make by hand

These are not scripted, because they change the machine beyond this app:

- A dedicated local user that signs in automatically (`netplwiz`).
- Power: never sleep, never turn off the display; set the PC's firmware to power on after a power cut.
- Touch: in Settings, Bluetooth and devices, Touch, turn off three- and four-finger gestures. Disable edge swipes with the group policy "Allow edge swipe" (Computer Configuration, Administrative Templates, Windows Components, Edge UI) set to Disabled.
- Notifications off; Windows Update active hours set around opening hours.
- On a 4K display any Windows scaling works: the app scales its 1920x1080 canvas to fit the window.

## Updating

Copy a new `dist/` over the old one. `index.html` is never cached, so the next restart of Edge shows the new version.

## What has and has not been tested

The server was exercised on a development machine (pages, geodata, byte ranges, path traversal refused, the map running from it). The start and auto-start scripts have only been syntax-checked. Gesture lock-down flags, auto-start, recovery after a crash and a long unattended run still need to be checked on the actual kiosk PC and touch panel.
