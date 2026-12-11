#!/bin/sh
# Install the fingerprint skill, which holds swipe graphs (and this pointer to it):
#   curl -fsSL https://raw.githubusercontent.com/shinyobjectz/raea-skills/main/skills/swipe-graph/install.sh | sh
# They go to ~/.claude/skills/fingerprint and ~/.claude/skills/swipe-graph (SKILLS_DIR=... for another agent's
# folder, e.g. ~/.codex/skills or ~/.agents/skills), and the `fingerprint` and `swipe` commands go to ~/.local/bin
# (BIN_DIR=...). Needs Node 18+, curl and tar.
set -eu
REF="${REF:-main}"
SKILLS_DIR="${SKILLS_DIR:-$HOME/.claude/skills}"
BIN_DIR="${BIN_DIR:-$HOME/.local/bin}"

command -v node >/dev/null 2>&1 || { echo "fingerprint needs Node 18 or newer: https://nodejs.org" >&2; exit 1; }
major=$(node -p 'process.versions.node.split(".")[0]')
[ "$major" -ge 18 ] || { echo "fingerprint needs Node 18 or newer (this is $(node --version))" >&2; exit 1; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL "https://codeload.github.com/shinyobjectz/raea-skills/tar.gz/$REF" | tar -xz -C "$tmp"
mkdir -p "$SKILLS_DIR" "$BIN_DIR"
for skill in fingerprint swipe-graph; do
  src=$(find "$tmp" -maxdepth 3 -type d -path "*/skills/$skill" | head -n 1)
  [ -n "$src" ] || { echo "$skill isn't in raea-skills@$REF" >&2; exit 1; }
  rm -rf "${SKILLS_DIR:?}/${skill:?}"
  cp -R "$src" "$SKILLS_DIR/$skill"
done
for cmd in fingerprint swipe; do
  cat > "$BIN_DIR/$cmd" <<EOF2
#!/bin/sh
exec node "$SKILLS_DIR/fingerprint/tools/$cmd.mjs" "\$@"
EOF2
  chmod +x "$BIN_DIR/$cmd"
done

echo "fingerprint installed in $SKILLS_DIR/fingerprint (swipe graphs are part of it)"
case ":$PATH:" in *":$BIN_DIR:"*) ;; *) echo "add $BIN_DIR to PATH to run \`fingerprint\` and \`swipe\` (or call node $SKILLS_DIR/fingerprint/tools/swipe.mjs)";; esac
echo "next: swipe login   (a raea Pro or Studio sign-in, for pulling posts; RAEA_TOKEN works where nobody can press a link)"
