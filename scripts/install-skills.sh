#!/usr/bin/env bash
# Install OpenSci Presentation as an Agent Skill.
#
#   npm run install:skills              # install (refuses to overwrite)
#   npm run install:skills -- --force   # replace an existing install
#   npm run install:skills -- --dry-run # print the plan only
#
# Destination: ${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}/opensci-presentation
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST_ROOT="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
DEST="$DEST_ROOT/opensci-presentation"
FORCE=0
DRY=0

for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    --dry-run) DRY=1 ;;
    -h|--help)
      sed -n '2,9p' "$0"
      exit 0
      ;;
    *)
      echo "error: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if [[ -e "$DEST" && $FORCE -eq 0 ]]; then
  echo "error: $DEST already exists; pass --force to replace it" >&2
  exit 1
fi

for path in SKILL.md skills references LICENSE; do
  if [[ ! -e "$ROOT/$path" ]]; then
    echo "error: missing $ROOT/$path" >&2
    exit 1
  fi
done

echo "install: $ROOT"
echo "      →  $DEST"

if [[ $DRY -eq 1 ]]; then
  echo "dry run: nothing written"
  exit 0
fi

mkdir -p "$DEST_ROOT"
STAGE="$DEST_ROOT/.opensci-presentation.stage.$$"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp "$ROOT/SKILL.md" "$STAGE/SKILL.md"
cp "$ROOT/LICENSE" "$STAGE/LICENSE"
cp -R "$ROOT/skills" "$STAGE/skills"
cp -R "$ROOT/references" "$STAGE/references"
mkdir -p "$STAGE/scripts"
cp "$ROOT/scripts/export-pptx.mjs" "$STAGE/scripts/export-pptx.mjs"

if [[ -e "$DEST" ]]; then
  rm -rf "$DEST"
fi
mv "$STAGE" "$DEST"

echo "installed: $(find "$DEST" -type f | wc -l | tr -d ' ') files"
echo "restart your agent session to pick up the new skill."
