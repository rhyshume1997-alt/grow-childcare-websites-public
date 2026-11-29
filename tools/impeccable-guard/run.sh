#!/bin/sh
# Runs a command with Impeccable's safety settings forced on. Every Impeccable call in this repo goes through here.
#  - IMPECCABLE_LIVE_COPY_AGENT=chat : live mode's "Apply" goes only to a chat session that is polling, which
#    then edits files with its own normal permissions. It never launches a subprocess (tested). Unset, it would
#    run `claude --permission-mode bypassPermissions` or `codex --dangerously-bypass-approvals-and-sandbox`.
#    Owner decision 2026-11-29, as START HERE asks.
#  - bin/ is put first on PATH, so even if that setting were ignored, the `claude` and `codex` it would find
#    are stand-ins that refuse to run.
#  - Telemetry off.
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
export IMPECCABLE_LIVE_COPY_AGENT=chat
export IMPECCABLE_NO_TELEMETRY=1
export DO_NOT_TRACK=1
export PATH="$HERE/bin:$PATH"
exec "$@"
