# Focus widget

A soft-UI deep-work companion that sits on your Windows desktop. One sage surface, one tangerine accent, and everything you need for a focus session in a single glance: a timer dial, background ambience, a breathing guide, a do-not-disturb switch and a daily streak.

**Website and install guide:** https://danny19862025.github.io/focus-widget/

<p align="center">
  <img src="docs/screenshot.png" alt="The focus widget mid-session: timer running, do-not-disturb on, breathing guide on inhale" width="340">
</p>

The widget is a small frameless window. Drag it anywhere, hide it to the system tray, keep it on top of other windows, or have it open when Windows starts.

## Contents

- [Features](#features)
- [Install](#install)
- [Using the widget](#using-the-widget)
- [Tray menu](#tray-menu)
- [Where your data lives](#where-your-data-lives)
- [Uninstall](#uninstall)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [Project layout](#project-layout)

## Features

| Widget | What it does |
| --- | --- |
| **Clock** | Live date and time in the top corner. |
| **Current block** | Which focus block of the day you're on (`S.01`, `S.02`…) and whether it's a `deep` block or a `break`. Buttons reset the timer or switch between focus and break. |
| **Timer dial** | An orange arc and needle sweep round as the block runs. Click the dial to change the length: focus 25 / 45 / 60 / 15 min, break 5 / 10 / 15 min. |
| **Start focus** | Starts, pauses and resumes the timer. Turns orange and reads *focusing · deep work* while running. The **+** button adds 5 minutes, even mid-block. |
| **Ambience player** | Three soundscapes generated live in the app (no audio files): *Rainfall*, *Brown noise* and *Low tide*. Two orange blobs melt together and split apart with the sound. |
| **Ambience volume** | A liquid tube that sets the ambience volume. Drag it, scroll on it, or focus it and use the arrow keys. |
| **Breathe** | A guided 4-7-8 round: inhale 4 s, hold 7 s, exhale 8 s, four cycles. The orb grows and shrinks with each step. Click to start or stop. |
| **Do not disturb** | Mutes the widget's own chime and pop-up alert when a block ends. It does not change Windows' own notification settings. |
| **Day streak** | Days in a row you've finished at least one focus block. The ring fills as you complete today's blocks (daily goal: 4). |

When a focus block ends the widget plays a soft two-note chime, logs the block, moves the streak forward and switches to a break. When the break ends it switches back to focus. Timing stays accurate while the widget is hidden in the tray.

## Install

There are two ways in: download the ready-made app (quickest), or build it yourself from source.

### Option A: download (recommended)

1. Go to the [latest release](https://github.com/danny19862025/focus-widget/releases/latest) and download `FocusWidget-1.0.0-win-x64.zip` (about 155 MB).
2. Unzip it into your user programs folder. From the folder you downloaded to, run this. It replaces any earlier copy; your settings and streak are stored elsewhere and are kept:

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Programs\FocusWidget" -ErrorAction Ignore; Expand-Archive FocusWidget-1.0.0-win-x64.zip "$env:LOCALAPPDATA\Programs" -Force; Rename-Item "$env:LOCALAPPDATA\Programs\FocusWidget-win32-x64" FocusWidget
```

   Or unzip it with File Explorer and move the `FocusWidget-win32-x64` folder anywhere you like.

3. Carry on from [step 6 below](#6-install-it-permanently), skipping its first `Copy-Item` command: add the Start menu shortcut, launch it, and turn on **Start with Windows** if you want it.

The first time you run it, Windows SmartScreen will probably warn you because the app isn't code-signed. See [Troubleshooting](#troubleshooting).

To check the download wasn't corrupted, compare its SHA-256 hash with the one in the release notes:

```powershell
Get-FileHash FocusWidget-1.0.0-win-x64.zip
```

### Option B: build from source

You build the widget once from source, which gives you a standalone `FocusWidget.exe`, then copy it somewhere permanent.

### 1. Prerequisites

- **Windows 10 or 11** (64-bit)
- **[Node.js](https://nodejs.org/) 20 or newer**, which includes npm
- **[Git](https://git-scm.com/download/win)**

Check they're installed:

```powershell
node -v
```

```powershell
git --version
```

### 2. Get the code

```powershell
git clone https://github.com/danny19862025/focus-widget.git
```

```powershell
cd focus-widget
```

### 3. Install dependencies

```powershell
npm install
```

This downloads Electron, about 100 MB.

### 4. Try it

```powershell
npm start
```

The widget opens in the top-right corner of your main screen. Quit it from the tray icon when you're done.

### 5. Build the exe

```powershell
npm run package
```

This creates `dist\FocusWidget-win32-x64\`, a self-contained folder with `FocusWidget.exe` and everything it needs. Node.js isn't needed to run it.

### 6. Install it permanently

Copy the built folder into your user programs folder:

```powershell
Copy-Item -Recurse -Force dist\FocusWidget-win32-x64 "$env:LOCALAPPDATA\Programs\FocusWidget"
```

Add a Start menu shortcut so you can launch it like any other app. Windows also shows the widget's end-of-block pop-up more reliably for apps that have one:

```powershell
$shell = New-Object -ComObject WScript.Shell; $lnk = $shell.CreateShortcut("$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Focus Widget.lnk"); $lnk.TargetPath = "$env:LOCALAPPDATA\Programs\FocusWidget\FocusWidget.exe"; $lnk.Save()
```

Launch it:

```powershell
& "$env:LOCALAPPDATA\Programs\FocusWidget\FocusWidget.exe"
```

To have it open every time you sign in, right-click the tray icon and tick **Start with Windows**. Do this from the copy you just installed, not from `dist`: the option remembers the exact exe it was turned on from.

### Updating

**From a download:** quit the widget from the tray, download the new release zip, then replace the installed files with it (change the file name to match the version you downloaded):

```powershell
Expand-Archive FocusWidget-1.0.0-win-x64.zip $env:TEMP\FocusWidget-update -Force; Copy-Item -Recurse -Force $env:TEMP\FocusWidget-update\FocusWidget-win32-x64\* "$env:LOCALAPPDATA\Programs\FocusWidget"; Remove-Item -Recurse -Force $env:TEMP\FocusWidget-update
```

**From source:** pull the latest code, rebuild, quit the running widget from the tray, then copy the new build over the old one:

```powershell
git pull
```

```powershell
npm install
```

```powershell
npm run package
```

```powershell
Copy-Item -Recurse -Force dist\FocusWidget-win32-x64\* "$env:LOCALAPPDATA\Programs\FocusWidget"
```

Your settings and streak are kept, since they're stored separately (see below).

## Using the widget

- **Move it:** drag any empty part of the panel. It remembers where you leave it.
- **Pin it on top:** the pin button in the top-right corner keeps it above other windows. Click again to unpin.
- **Hide it:** the **–** button hides it to the tray. Click the tray icon to bring it back.
- **Change block length:** click the dial while the timer is stopped and at the start of a block. Reset first if you've already started.
- **Skip ahead:** the skip button next to *Current block* jumps between focus and break without logging a block.
- **Change sound:** use the ‹ and › buttons under the ambience screen, and ▶ / ❚❚ to play or pause.

## Tray menu

Right-click the tray icon (an orange dot on a sage tile; it may be in the hidden-icons area behind the **^** arrow):

| Item | What it does |
| --- | --- |
| Show / hide | Toggles the widget. A left-click on the icon does the same. |
| Keep on top | Same as the pin button. |
| Start with Windows | Opens the widget when you sign in. |
| Reset position | Moves the widget back to the top-right corner of your main screen. Useful after unplugging a monitor. |
| Quit | Closes the widget completely. |

## Where your data lives

Everything stays on your PC, in `%APPDATA%\focus-widget`:

- block lengths, volume, chosen soundscape and do-not-disturb setting
- today's block count and your day streak
- the widget's window position and keep-on-top setting

Nothing is sent anywhere. The widget makes no network requests.

To start fresh, quit the widget and delete that folder.

## Uninstall

1. Right-click the tray icon, untick **Start with Windows**, then choose **Quit**.
2. Delete the app and its shortcut:

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Programs\FocusWidget"
```

```powershell
Remove-Item "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Focus Widget.lnk"
```

3. Optionally delete your settings and streak:

```powershell
Remove-Item -Recurse -Force "$env:APPDATA\focus-widget"
```

## Troubleshooting

**Windows SmartScreen says it "protected your PC".** The exe isn't code-signed, so Windows doesn't recognise it. Since you built it yourself from this source, choose **More info → Run anyway**.

**I can't see the widget.** It may be hidden or on a screen that's no longer connected. Click the tray icon, or right-click it and choose **Reset position**.

**I can't find the tray icon.** Click the **^** arrow at the right end of the taskbar. Drag the icon onto the taskbar to keep it visible.

**There's no sound.** Check the ambience volume tube isn't at 0% and that ▶ was pressed. Do not disturb only mutes the end-of-block chime, not the ambience.

**No pop-up when a block ends.** Check Do not disturb is off. Windows may also hold back notifications from apps without a Start menu shortcut, or while Windows' own Do not disturb / Focus is on. The chime still plays.

**Opening it a second time does nothing.** Only one copy runs at a time. A second launch brings the existing widget into view.

## Development

```powershell
npm start
```

Runs the widget from source. Edit files in `src/`, then quit from the tray and run `npm start` again to see the changes.

```powershell
npm run package
```

Builds the standalone Windows app into `dist/` with [@electron/packager](https://github.com/electron/packager).

Built with [Electron](https://www.electronjs.org/), plain HTML, CSS and JavaScript, the Web Audio API for the soundscapes and chime, and an SVG "goo" filter for the melting blobs and switch. No UI framework.

## Project layout

```
focus-widget/
├── main.js          Window, tray menu, start-with-Windows, saved position
├── preload.js       The small bridge the page uses to pin and hide the window
├── src/
│   ├── index.html   Widget markup and the SVG goo filter
│   ├── styles.css   Soft-UI surfaces, shadows and motion
│   ├── widget.js    Timer, streak, breathing, volume and player logic
│   └── audio.js     Generated soundscapes and the end-of-block chime
├── assets/          App and tray icons
└── docs/            README screenshot
```

## Credits

Visual direction inspired by a soft-UI focus-app concept shared by [@uxmurad](https://www.instagram.com/uxmurad/) on Instagram. The code, sounds and icons in this repository are original.
