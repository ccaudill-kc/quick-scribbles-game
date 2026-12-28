#!/bin/bash
# What runs when the Quick Scribbles app is opened: start the server, open the page.
here="$(cd "$(dirname "$0")/../Resources" && pwd)"
# Apps don't see the Terminal's settings, so look where Node.js usually lives.
for node in "$(cat "$here/node-path" 2>/dev/null)" /usr/local/bin/node /opt/homebrew/bin/node; do
  [ -x "$node" ] && break
  node=""
done
say() { osascript -e "display alert \"Quick Scribbles\" message \"$1\"" >/dev/null; }
if [ -z "$node" ]; then say "Node.js is missing. Install the LTS version from nodejs.org, then open this again."; exit 1; fi
"$node" "$here/game/server.mjs" --background || say "The game could not start. Restart the laptop and try again."
