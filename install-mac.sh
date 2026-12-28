#!/bin/bash
# Makes the Quick Scribbles app on a Mac. Run it again any time to get the latest version:
#   curl -fsSL https://ccaudill-kc.github.io/quick-scribbles-game/install-mac.sh | bash
main() {
  set -e
  [ "$(uname)" = Darwin ] || { echo "This is for Macs. On other computers, see the README."; exit 1; }
  node="$(command -v node || true)"
  [ -n "$node" ] || { echo "Node.js is missing. Install the LTS version from https://nodejs.org, then run this again."; exit 1; }

  work="$(mktemp -d)"
  trap 'rm -rf "$work"' EXIT
  echo "Downloading Quick Scribbles..."
  curl -fsSL "https://codeload.github.com/ccaudill-kc/quick-scribbles-game/tar.gz/refs/heads/${QS_BRANCH:-main}" | tar xz -C "$work" --strip-components 1

  new="$work/Quick Scribbles.app/Contents"
  mkdir -p "$new/MacOS" "$new/Resources/game"
  cp "$work/mac/Info.plist" "$new/Info.plist"
  cp "$work/mac/quick-scribbles.sh" "$new/MacOS/quick-scribbles"
  chmod +x "$new/MacOS/quick-scribbles"
  cp "$work/mac/app.icns" "$new/Resources/app.icns"
  echo "$node" > "$new/Resources/node-path"
  for part in server.mjs index.html manifest.webmanifest css js fonts icons sounds vendor; do cp -R "$work/$part" "$new/Resources/game/"; done

  app="$HOME/Applications/Quick Scribbles.app"
  mkdir -p "$HOME/Applications"
  rm -rf "$app"
  mv "$work/Quick Scribbles.app" "$app"
  touch "$app"
  echo "Done. Quick Scribbles is in the Applications folder inside your home folder."
  echo "Double-click it to play. Drag it to the Dock to keep it handy."
  open -R "$app"
}
main
