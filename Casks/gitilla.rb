cask "gitilla" do
  arch arm: "aarch64", intel: "x64"

  version "0.10.1"
  sha256 arm:   "bc04ae2ebf395b3cafdf6270f235aeb9fc6c06090f375cde44be59548d3dc1a8",
         intel: "78ec5a6dbb75d0ca004fa513b7fe31ae9a2505c95b507468dad8b7a001427924"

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
