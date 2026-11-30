#!/usr/bin/env bash
# Build this fork and install it into every local editor that has a CLI (Cursor, VS Code).
# Replaces the marketplace build (CodeSmith.markdown-inline-editor-vscode) so the two never run side by side.
#
# Usage: scripts/install-local.sh [--skip-tests]
set -euo pipefail

UPSTREAM_ID="CodeSmith.markdown-inline-editor-vscode"
EDITOR_CLIS=(cursor code)

cd "$(dirname "$0")/.."
VSIX="$PWD/dist/extension.vsix"
EXTENSION_ID="$(node -p "const p = require('./package.json'); p.publisher + '.' + p.name")"

if [[ "${1:-}" != "--skip-tests" ]]; then
  echo "==> Running tests"
  npm test --silent
fi

echo "==> Building $EXTENSION_ID"
npm run build --silent

installed_any=false
for cli in "${EDITOR_CLIS[@]}"; do
  if ! command -v "$cli" >/dev/null 2>&1; then
    echo "==> $cli: CLI not found, skipping"
    continue
  fi
  installed="$("$cli" --list-extensions 2>/dev/null)"
  if grep -qix "$UPSTREAM_ID" <<<"$installed"; then
    echo "==> $cli: uninstalling $UPSTREAM_ID"
    "$cli" --uninstall-extension "$UPSTREAM_ID" 2>&1 | grep -v -i deprecat || true
  fi
  echo "==> $cli: installing $VSIX"
  "$cli" --install-extension "$VSIX" --force 2>&1 | grep -v -i deprecat || true
  if "$cli" --list-extensions 2>/dev/null | grep -qix "$EXTENSION_ID"; then
    installed_any=true
  else
    echo "==> $cli: $EXTENSION_ID is not listed after install" >&2
    exit 1
  fi
done

if [[ "$installed_any" == false ]]; then
  echo "No editor CLI found (looked for: ${EDITOR_CLIS[*]})" >&2
  exit 1
fi
echo "==> Done. Run 'Developer: Reload Window' in open editor windows to load the new build."
