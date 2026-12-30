cask "gitilla" do
  arch arm: "aarch64", intel: "x64"

  version "0.12.0"
  sha256 arm:   "21739f4fa757cd5e0c1b7299b5a4ee975d5f6b4e1de5f36cfa73ee7888f411a3",
         intel: "8cacfc6fefdd4f5e1ead515dcfc0271c1fd9ee47a045acda1dec05be43784c6e"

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
