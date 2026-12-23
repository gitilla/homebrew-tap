# Homebrew Tap for Gitilla

Official [Homebrew](https://brew.sh/) tap for [Gitilla](https://github.com/gitilla/gitilla) — a fast, keyboard-friendly desktop Git client built with Tauri, React, and Rust.

## Install

```sh
brew install --cask gitilla/tap/gitilla
```

Or tap first, then install:

```sh
brew tap gitilla/tap
brew install --cask gitilla
```

## Updates

Gitilla includes a built-in signed auto-updater (`auto_updates true`), so updates are handled in-app (Settings → **About**). To force a Homebrew reinstall to the latest tap version anyway:

```sh
brew upgrade --cask --greedy gitilla
```

## macOS Gatekeeper note

Gitilla is currently ad-hoc signed while macOS Developer ID notarization is not yet configured. If macOS Gatekeeper warns on first launch, open **System Settings → Privacy & Security** and choose **Open Anyway**, or run:

```sh
xattr -dr com.apple.quarantine "/Applications/Gitilla.app"
```

## Uninstall

```sh
brew uninstall --cask gitilla
```

To also remove local application data, caches, logs, and preferences:

```sh
brew uninstall --cask --zap gitilla
```
