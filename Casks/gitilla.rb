cask "gitilla" do
  arch arm: "aarch64", intel: "x64"

  version "0.9.0"
  sha256 arm:   "370ce329373f8d652c9ce28f2637ce4c7bd883ec98f4fd8084481cb83e125cc9",
         intel: "e8ee5ccc015f9f728e87d1b71eedfc000afa08f83d8d313f5758d6be257949df"

  url "https://github.com/gitilla/gitilla/releases/download/v#{version}/Gitilla_#{version}_#{arch}.dmg",
      verified: "github.com/gitilla/gitilla/"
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
