# TwinMind Distribution

TwinMind is a local-first Electron desktop app. It can be run from source on
Windows and macOS, and it can produce platform installers with Electron Builder.

## Run From Source

Install dependencies once:

```sh
npm install
```

Start the development app:

```sh
npm start
```

Windows users can also double-click `start.bat`. macOS users can run:

```sh
chmod +x start.command
./start.command
```

## Build Windows Releases

Create both Windows release artifacts:

```sh
npm run dist:win
```

The finished files are written to `dist/`:

```text
dist/TwinMind-1.0.0-Setup-x64.exe
dist/TwinMind-1.0.0-Portable-x64.exe
```

## Build macOS Releases

Run macOS release builds on a Mac:

```sh
npm run dist:mac
```

For a single architecture:

```sh
npm run dist:mac:x64
npm run dist:mac:arm64
```

The finished files are written to `dist/`:

```text
dist/TwinMind-1.0.0-mac-x64.dmg
dist/TwinMind-1.0.0-mac-arm64.dmg
dist/TwinMind-1.0.0-mac-x64.zip
dist/TwinMind-1.0.0-mac-arm64.zip
```

## Recommended Hosting

Use one of these simple channels:

- GitHub Releases for versioned public downloads.
- Google Drive or OneDrive for private tester links.
- A landing page download button that points to the latest installer.

## User Data

User data stays local in Electron's user data directory. The Windows installer
does not delete app data on uninstall.

## Signing Notes

The current Windows build intentionally skips executable signing and metadata
editing so unsigned builds work on machines without symlink privileges. When
you add a Windows signing certificate, remove `signAndEditExecutable: false`
from the Windows build config.

The current macOS build is unsigned (`identity: null`). Users may need to approve
the app in System Settings the first time they open it. For public distribution,
enroll in the Apple Developer Program and add Developer ID signing and
notarization.
