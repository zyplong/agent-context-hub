#!/bin/sh
# Safe entrypoint for a macOS LaunchAgent or another local service manager.
# It starts a built HTTP server without relying on npm being on PATH.
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PROJECT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
ENV_FILE=${PERSONAL_CONTEXT_ENV_FILE:-"$PROJECT_DIR/.env"}
ENTRYPOINT="$PROJECT_DIR/dist/http/index.js"
NODE_BIN=${PERSONAL_CONTEXT_NODE_BIN:-"$(command -v node || true)"}

fail() {
  echo "Agent Context Hub: $1" >&2
  exit 1
}

[ -d "$PROJECT_DIR" ] || fail "project directory is unavailable (including an unmounted external disk): $PROJECT_DIR"
[ -f "$ENV_FILE" ] || fail "environment file is unavailable: $ENV_FILE"
[ -f "$ENTRYPOINT" ] || fail "built server is unavailable: run npm run build"
[ -n "$NODE_BIN" ] || fail "Node.js was not found; set PERSONAL_CONTEXT_NODE_BIN to an absolute node path"
case "$NODE_BIN" in
  /*) ;;
  *) fail "Node.js path must be absolute: $NODE_BIN" ;;
esac
[ -x "$NODE_BIN" ] || fail "Node.js is not executable: $NODE_BIN"

KEY_FILE=$(sed -n 's/^PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY_FILE=//p' "$ENV_FILE" | tail -n 1 | sed "s/^['\"]//;s/['\"]$//")
INLINE_KEY=$(sed -n 's/^PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY=//p' "$ENV_FILE" | tail -n 1)
if [ -n "$KEY_FILE" ] && [ ! -f "$KEY_FILE" ]; then
  fail "private-key file is unavailable: $KEY_FILE"
fi
if [ -z "$KEY_FILE" ] && [ -z "$INLINE_KEY" ]; then
  fail "set PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY_FILE or PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY in .env"
fi

exec "$NODE_BIN" --env-file="$ENV_FILE" "$ENTRYPOINT"
