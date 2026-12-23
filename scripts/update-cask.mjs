#!/usr/bin/env node
// Updates Casks/gitilla.rb from a published Gitilla GitHub Release.
//
// Usage:
//   node scripts/update-cask.mjs [--tag vX.Y.Z] [--cask Casks/gitilla.rb] [--dry-run]
//
// Environment:
//   GITHUB_TOKEN               Optional token to avoid GitHub API rate limits.
//   GITILLA_CHECKSUMS_FILE     Optional path to a pre-verified SHA256SUMS.txt file.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const UPSTREAM_OWNER = "gitilla";
const UPSTREAM_REPO = "gitilla";
const SHA256_RE = /^[0-9a-f]{64}$/;
const SEMVER_TAG_RE = /^v([0-9]+\.[0-9]+\.[0-9]+)$/;
const CHECKSUM_LINE_RE = /^([0-9a-fA-F]{64}) [ *](.+)$/;

function parseArgs(argv) {
  const opts = {
    tag: "",
    caskPath: "Casks/gitilla.rb",
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--tag") {
      opts.tag = argv[++i] ?? "";
    } else if (arg === "--cask") {
      opts.caskPath = argv[++i] ?? "";
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function githubHeaders(accept = "application/vnd.github+json") {
  const headers = {
    Accept: accept,
    "User-Agent": "gitilla-homebrew-tap-updater",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: githubHeaders() });
  if (!res.ok) {
    throw new Error(`GitHub API request failed (${res.status}) for ${url}: ${await res.text()}`);
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, { headers: githubHeaders("application/octet-stream") });
  if (!res.ok) {
    throw new Error(`Download failed (${res.status}) for ${url}`);
  }
  return res.text();
}

function parseChecksums(content) {
  const map = new Map();
  for (const rawLine of String(content).replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = CHECKSUM_LINE_RE.exec(line);
    if (!match) {
      throw new Error(`Invalid SHA256SUMS.txt line: ${line}`);
    }
    map.set(match[2], match[1].toLowerCase());
  }
  return map;
}

function normalizeGitHubDigest(digest) {
  if (typeof digest !== "string") return null;
  const trimmed = digest.trim().toLowerCase();
  const value = trimmed.startsWith("sha256:") ? trimmed.slice("sha256:".length) : trimmed;
  return SHA256_RE.test(value) ? value : null;
}

export function renderCask({ version, armSha256, intelSha256 }) {
  if (!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(version)) {
    throw new Error(`Invalid version for Cask: ${version}`);
  }
  if (!SHA256_RE.test(armSha256)) {
    throw new Error(`Invalid arm64 SHA-256: ${armSha256}`);
  }
  if (!SHA256_RE.test(intelSha256)) {
    throw new Error(`Invalid intel SHA-256: ${intelSha256}`);
  }

  return `cask "gitilla" do
  arch arm: "aarch64", intel: "x64"

  version "${version}"
  sha256 arm:   "${armSha256}",
         intel: "${intelSha256}"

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
`;
}

async function resolveRelease(tag) {
  if (tag) {
    const normalizedTag = tag.startsWith("v") ? tag : `v${tag}`;
    if (!SEMVER_TAG_RE.test(normalizedTag)) {
      throw new Error(`Expected stable SemVer tag like v0.10.0, got: ${tag}`);
    }
    return fetchJson(
      `https://api.github.com/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/releases/tags/${encodeURIComponent(normalizedTag)}`,
    );
  }
  return fetchJson(
    `https://api.github.com/repos/${UPSTREAM_OWNER}/${UPSTREAM_REPO}/releases/latest`,
  );
}

async function resolveAssetSha256(asset, checksumMap) {
  const fromSums = checksumMap?.get(asset.name) ?? null;
  const fromGitHub = normalizeGitHubDigest(asset.digest);

  if (fromSums && fromGitHub && fromSums !== fromGitHub) {
    throw new Error(
      `Checksum mismatch for ${asset.name}: SHA256SUMS.txt has ${fromSums}, GitHub API has ${fromGitHub}`,
    );
  }

  const sha256 = fromSums ?? fromGitHub;
  if (!sha256) {
    throw new Error(`Could not determine SHA-256 digest for ${asset.name}`);
  }
  return sha256;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const release = await resolveRelease(opts.tag);

  if (release.draft) {
    throw new Error(`Refusing to update Cask from draft release ${release.tag_name}`);
  }
  if (release.prerelease) {
    console.log(`Skipping prerelease ${release.tag_name}`);
    return;
  }

  const tagMatch = SEMVER_TAG_RE.exec(String(release.tag_name ?? ""));
  if (!tagMatch) {
    throw new Error(`Unsupported release tag format (expected vX.Y.Z): ${release.tag_name}`);
  }
  const version = tagMatch[1];

  const assets = Array.isArray(release.assets) ? release.assets : [];
  const armAssetName = `Gitilla_${version}_aarch64.dmg`;
  const intelAssetName = `Gitilla_${version}_x64.dmg`;

  const armAsset = assets.find((a) => a.name === armAssetName);
  const intelAsset = assets.find((a) => a.name === intelAssetName);
  if (!armAsset || !intelAsset) {
    throw new Error(
      `Release ${release.tag_name} is missing macOS DMG assets (need ${armAssetName} and ${intelAssetName})`,
    );
  }

  let checksumMap = null;
  if (process.env.GITILLA_CHECKSUMS_FILE) {
    checksumMap = parseChecksums(readFileSync(process.env.GITILLA_CHECKSUMS_FILE, "utf8"));
  } else {
    const checksumAsset = assets.find((a) => a.name === "SHA256SUMS.txt");
    if (checksumAsset?.browser_download_url) {
      checksumMap = parseChecksums(await fetchText(checksumAsset.browser_download_url));
    }
  }

  const armSha256 = await resolveAssetSha256(armAsset, checksumMap);
  const intelSha256 = await resolveAssetSha256(intelAsset, checksumMap);

  const rendered = renderCask({ version, armSha256, intelSha256 });
  const caskFile = resolve(opts.caskPath);
  const existing = readFileSync(caskFile, "utf8");

  if (existing === rendered) {
    console.log(`Cask is already up to date at v${version}.`);
    return;
  }

  if (opts.dryRun) {
    console.log(`[dry-run] Would update ${opts.caskPath} to v${version}`);
    return;
  }

  writeFileSync(caskFile, rendered, "utf8");
  console.log(`Updated ${opts.caskPath} to v${version} (arm64: ${armSha256}, x64: ${intelSha256}).`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
