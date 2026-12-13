#!/bin/sh
# The old install line (curl -fsSL .../skills/swipe-graph/install.sh | sh): swipe graphs are part of the fingerprint
# skill, so this runs fingerprint's installer, which installs both skills and both commands (same REF, SKILLS_DIR, BIN_DIR).
set -eu
s=$(curl -fsSL "https://raw.githubusercontent.com/shinyobjectz/raea-skills/${REF:-main}/skills/fingerprint/install.sh")
exec sh -c "$s"
