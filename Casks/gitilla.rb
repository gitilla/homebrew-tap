cask "gitilla" do
  arch arm: "aarch64", intel: "x64"

  version "0.11.0"
  sha256 arm:   "8da240657a3a968a51381a5c56af907b24b0cbef744e812e95ae7c4e03762291",
         intel: "09d9f532c17eb3bf172ba7c1820627094def686225d45e89ffb9fc01525d81be"

  url "https://github.com/gitilla/gitilla/releases/download/v#{version}/Gitilla_#{version}_#{arch}.dmg"
  name "Gitilla"
  desc "Fast, keyboard-friendly desktop Git client built with Tauri, React, and Rust"
  homepage "https://gitilla.github.io/"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true

  app "Gitilla.app"

  zap trash: [
    "~/Library/Application Support/com.gitilla.desktop",
    "~/Library/Caches/com.gitilla.desktop",
    "~/Library/Logs/com.gitilla.desktop",
    "~/Library/Preferences/com.gitilla.desktop.plist",
    "~/Library/Saved Application State/com.gitilla.desktop.savedState",
    "~/Library/WebKit/com.gitilla.desktop",
  ]

  caveats <<~EOS
    Gitilla is not yet notarized with an Apple Developer ID.
    If macOS Gatekeeper blocks the first launch, open System Settings ->
    Privacy & Security and click "Open Anyway", or run:
      xattr -dr com.apple.quarantine "/Applications/Gitilla.app"
  EOS
end
