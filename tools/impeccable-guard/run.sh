#!/bin/sh
# Runs a command with Impeccable's safety settings forced on. Every Impeccable call in this repo goes through here.
#  - IMPECCABLE_LIVE_COPY_AGENT=off : live mode's "Apply" may not launch any agent (it would otherwise run
#    `claude --permission-mode bypassPermissions` or `codex --dangerously-bypass-approvals-and-sandbox`).
#  - bin/ is put first on PATH, so even if that setting were ignored, the `claude` and `codex` it would find
#    are stand-ins that refuse to run.
#  - Telemetry off.
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
export IMPECCABLE_LIVE_COPY_AGENT=off
export IMPECCABLE_NO_TELEMETRY=1
export DO_NOT_TRACK=1
export PATH="$HERE/bin:$PATH"
exec "$@"
